import { matchedData } from 'express-validator';
import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';
import { env } from '../config/env.js';
import { RosterEntry } from '../models/RosterEntry.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateCode } from '../utils/codes.js';
import { recordAudit, notify, notifyAdmins } from '../utils/audit.js';
import { signToken } from '../utils/token.js';

const RESET_LINK_MINUTES = 60;

// No real email is sent in this prototype. Outside production the API returns the code in the
// response, so the front end can show the "Open email (demo)" button. In production it never does.
const demoOnly = (key, value) => (env.showDemoCodes ? { [key]: value } : {});

// POST /api/auth/login   body: { email, password }
export async function login(req, res) {
    const { email, password } = matchedData(req, { locations: ['body'] });

    // The hash is hidden by default, so ask for it on purpose.
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    // One message for "no such email" and "wrong password", so nobody can find out which emails exist.
    if (!user || !(await user.checkPassword(password))) {
        throw ApiError.unauthorized('Email or password is not correct.');
    }
    if (user.status === ACCOUNT_STATUS.DISABLED) {
        throw ApiError.forbidden('This account is disabled. Contact the administrator.');
    }
    if (user.status === ACCOUNT_STATUS.PENDING) {
        throw ApiError.forbidden('Activate your account with the link in your email first.');
    }

    await recordAudit({ user, action: 'sign_in' });
    res.json({ data: { token: signToken(user), user } }); // user has no secrets (see User.js)
}

// GET /api/auth/me   header: Authorization: Bearer <token>
export function me(req, res) {
    res.json({ data: req.user });
}

// POST /api/auth/logout   header: Authorization: Bearer <token>
// The token itself cannot be cancelled (it just expires), so this only writes the audit line.
// The front end should still delete its saved token.
export async function logout(req, res) {
    await recordAudit({ user: req.user, action: 'sign_out' });
    res.status(204).end();
}

// POST /api/auth/sign-up   body: { email, password, confirm }
// Only students on the approved list (the roster) can sign up. The account starts as "pending".
export async function signUp(req, res) {
    const { email, password } = matchedData(req, { locations: ['body'] });
    const address = email.toLowerCase();

    const row = await RosterEntry.findOne({ email: address });
    if (!row) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: 'email', message: 'We could not find this email in the approved student list. Contact the coordinator.' },
        ]);
    }
    if (row.hasAccount || (await User.exists({ email: address }))) {
        throw ApiError.conflict('An account with this email already exists.');
    }

    const activationCode = generateCode();
    const created = await User.create({
        name: row.name,
        email: address,
        passwordHash: await User.hashPassword(password),
        role: ROLES.STUDENT,
        status: ACCOUNT_STATUS.PENDING,
        activationCode,
    });
    row.hasAccount = true;
    await row.save();

    await recordAudit({ user: created, actor: created, action: 'account_created' });
    await notifyAdmins({
        title: 'New account created',
        body: `${row.name} (${address}) signed up and is waiting to activate the account.`,
        link: `/admin/users?highlight=${encodeURIComponent(address)}`,
    });
    res.status(201).json({
        data: { name: row.name, email: address, message: 'Check your email for the activation link.', ...demoOnly('activationCode', activationCode) },
    });
}

// Finds the pending account that owns an activation code, or stops with 404.
async function findPendingByCode(code) {
    const user = await User.findOne({ activationCode: code }).select('+activationCode');
    if (!user) throw ApiError.notFound('This activation link is not valid, or it was already used.');
    return user;
}

// POST /api/auth/resend-activation   body: { email }   (the "Resend activation email" button on the sign-in page)
// Always gives the same answer, so nobody can find out which emails have accounts.
export async function resendActivationPublic(req, res) {
    const { email } = matchedData(req, { locations: ['body'] });
    const user = await User.findOne({ email: email.toLowerCase(), status: ACCOUNT_STATUS.PENDING });
    let activationCode;
    if (user) {
        activationCode = generateCode();
        user.activationCode = activationCode;
        await user.save();
        await recordAudit({ user, actor: user, action: 'activation_resent' });
    }
    res.json({
        data: { message: 'If this account is waiting for activation, we sent the link again.', ...(activationCode ? demoOnly('activationCode', activationCode) : {}) },
    });
}

// GET /api/auth/activate/:code   lets the page show "Hello <name>" before the student clicks Activate
export async function checkActivation(req, res) {
    const user = await findPendingByCode(matchedData(req).code);
    res.json({ data: { name: user.name, email: user.email } });
}

// POST /api/auth/activate/:code
export async function activate(req, res) {
    const user = await findPendingByCode(matchedData(req).code);
    user.status = ACCOUNT_STATUS.ACTIVE;
    user.activationCode = null; // a link works only once
    await user.save();
    await recordAudit({ user, actor: user, action: 'account_activated' });
    await notifyAdmins({
        title: 'Account activated',
        body: `${user.name} (${user.email}) activated the account and can sign in now.`,
        link: `/admin/users?highlight=${encodeURIComponent(user.email)}`,
    });
    res.json({ data: { message: 'Account activated. You can sign in now.' } });
}

// POST /api/auth/forgot-password   body: { email }
// Always gives the same answer, so nobody can find out which emails have accounts.
export async function forgotPassword(req, res) {
    const { email } = matchedData(req, { locations: ['body'] });
    const user = await User.findOne({ email: email.toLowerCase(), status: ACCOUNT_STATUS.ACTIVE });

    let resetCode;
    if (user) {
        resetCode = generateCode();
        user.resetCode = resetCode;
        user.resetExpiresAt = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);
        await user.save();
    }
    res.json({
        data: { message: 'If an active account exists for this email, we sent a link to reset the password.', ...(resetCode ? demoOnly('resetCode', resetCode) : {}) },
    });
}

// Finds the account that owns a reset code that has not expired, or stops with 404.
async function findByResetCode(code) {
    const user = await User.findOne({ resetCode: code, resetExpiresAt: { $gt: new Date() } }).select('+resetCode +resetExpiresAt');
    if (!user) throw ApiError.notFound('The reset link was already used or has expired.');
    return user;
}

// GET /api/auth/reset-password/:code   lets the page know the link is still good
export async function checkReset(req, res) {
    await findByResetCode(matchedData(req).code);
    res.json({ data: { valid: true } });
}

// POST /api/auth/reset-password/:code   body: { password, confirm }
export async function resetPassword(req, res) {
    const { code, password } = matchedData(req);
    const user = await findByResetCode(code);
    user.passwordHash = await User.hashPassword(password);
    user.resetCode = null; // a link works only once
    user.resetExpiresAt = null;
    await user.save();
    await recordAudit({ user, actor: user, action: 'password_reset' });
    await notify({
        user,
        title: 'Password changed',
        body: 'Your password was changed. If this was not you, contact the administrator.',
        link: '/settings',
    });
    res.json({ data: { message: 'Password updated. Sign in with your new password.' } });
}

// PATCH /api/auth/me/preferences   body: { emailUpdates?, announcements? }   (the signed-in user's own settings)
export async function updatePreferences(req, res) {
    const changes = matchedData(req, { locations: ['body'] });
    Object.assign(req.user.preferences, changes);
    await req.user.save();
    res.json({ data: req.user });
}

// POST /api/auth/change-password   body: { current, next, confirm }
export async function changePassword(req, res) {
    const { current, next } = matchedData(req, { locations: ['body'] });
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!(await user.checkPassword(current))) {
        throw ApiError.badRequest('Some fields are not valid', [{ field: 'current', message: 'Current password is incorrect.' }]);
    }
    if (current === next) {
        throw ApiError.badRequest('Some fields are not valid', [{ field: 'next', message: 'Choose a different password.' }]);
    }
    user.passwordHash = await User.hashPassword(next);
    await user.save();
    await recordAudit({ user, actor: user, action: 'password_changed' });
    res.json({ data: { message: 'Password changed.' } });
}
