import { matchedData } from 'express-validator';
import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';
import { env } from '../config/env.js';
import { RosterEntry } from '../models/RosterEntry.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit, notify } from '../utils/audit.js';
import { generateCode } from '../utils/codes.js';

const RESET_LINK_MINUTES = 60;
// No real email is sent. Outside production the API returns the code so the "Open email (demo)" button works.
const demoOnly = (key, value) => (env.showDemoCodes ? { [key]: value } : {});
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findUserOr404(id) {
    const user = await User.findById(id);
    if (!user) throw ApiError.notFound('User not found');
    return user;
}

// GET /api/users?search=&role=&status=&page=&limit=   -> { data: [...], total }
export async function listUsers(req, res) {
    const { search, role, status, page = 1, limit = 50 } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i'); // matches part of the name or the email
        filter.$or = [{ name: pattern }, { email: pattern }];
    }
    const [users, total] = await Promise.all([
        User.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit),
        User.countDocuments(filter),
    ]);
    res.json({ data: users, total });
}

// POST /api/users   body: { role, name?, email, password }   (the admin adds an account)
export async function createUser(req, res) {
    const { role, name, email, password } = matchedData(req, { locations: ['body'] });
    const address = email.toLowerCase();

    if (await User.exists({ email: address })) throw ApiError.conflict('An account with this email already exists.');

    let fullName = name;
    let row = null;
    if (role === ROLES.STUDENT) {
        row = await RosterEntry.findOne({ email: address });
        if (!row) {
            throw ApiError.badRequest('Some fields are not valid', [
                { field: 'email', message: 'This email is not on the approved student list. The coordinator must upload it first.' },
            ]);
        }
        fullName = row.name;
    }

    const activationCode = generateCode();
    const user = await User.create({
        name: fullName,
        email: address,
        passwordHash: await User.hashPassword(password), // the temporary password the admin chose
        role,
        status: ACCOUNT_STATUS.PENDING,
        activationCode,
    });
    if (row) {
        row.hasAccount = true;
        await row.save();
    }
    await recordAudit({ user, actor: req.user, action: 'account_created' });
    res.status(201).json({ data: user, ...demoOnly('activationCode', activationCode) });
}

// PATCH /api/users/:id   body: { role? , status? }
// An admin cannot change or disable their own account, so at least one active admin (you) always remains.
export async function updateUser(req, res) {
    const { id, role, status } = matchedData(req);
    const user = await findUserOr404(id);
    const isSelf = String(user._id) === String(req.user._id);
    let roleChange = null; // filled in below so we can write the audit line after saving
    let statusAction = null;

    if (role !== undefined && role !== user.role) {
        if (isSelf) throw ApiError.conflict('You cannot change your own role.');
        roleChange = `${user.role} → ${role}`;
        user.role = role;
    }

    if (status !== undefined && status !== user.status) {
        if (status === ACCOUNT_STATUS.DISABLED) {
            if (isSelf) throw ApiError.conflict('You cannot disable your own account.');
            }
        if (status === ACCOUNT_STATUS.ACTIVE && user.status === ACCOUNT_STATUS.PENDING) {
            throw ApiError.conflict('This account is waiting for the person to open their activation link.');
        }
        user.status = status;
        statusAction = status === ACCOUNT_STATUS.DISABLED ? 'account_disabled' : 'account_enabled';
    }

    await user.save();
    if (roleChange) {
        await recordAudit({ user, actor: req.user, action: 'role_changed', detail: roleChange });
        await notify({
            user,
            title: 'Your role was changed',
            body: `Your role is now ${user.role}. Sign out and sign in again to see your new pages.`,
        });
    }
    if (statusAction) await recordAudit({ user, actor: req.user, action: statusAction });
    res.json({ data: user });
}

// POST /api/users/:id/resend-activation   (for accounts that are still pending)
export async function resendActivation(req, res) {
    const user = await findUserOr404(matchedData(req).id);
    if (user.status !== ACCOUNT_STATUS.PENDING) throw ApiError.conflict('This account is not waiting for activation.');
    const activationCode = generateCode();
    user.activationCode = activationCode;
    await user.save();
    await recordAudit({ user, actor: req.user, action: 'activation_resent' });
    res.json({ data: { message: 'Activation link sent.', ...demoOnly('activationCode', activationCode) } });
}

// POST /api/users/:id/send-reset-link   (for active accounts)
export async function sendResetLink(req, res) {
    const user = await findUserOr404(matchedData(req).id);
    if (user.status !== ACCOUNT_STATUS.ACTIVE) throw ApiError.conflict('Only active accounts can get a reset link.');
    const resetCode = generateCode();
    user.resetCode = resetCode;
    user.resetExpiresAt = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);
    await user.save();
    await recordAudit({ user, actor: req.user, action: 'access_reset_sent' });
    res.json({ data: { message: 'Password reset link sent.', ...demoOnly('resetCode', resetCode) } });
}
