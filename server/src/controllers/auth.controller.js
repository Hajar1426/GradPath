import { matchedData } from 'express-validator';
import { ACCOUNT_STATUS } from '../constants/statusValues.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../utils/token.js';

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

    // TODO (audit events): write a "sign_in" audit event here once the AuditEvent model exists.
    res.json({ data: { token: signToken(user), user } }); // user has no secrets (see User.js)
}

// GET /api/auth/me   header: Authorization: Bearer <token>
export function me(req, res) {
    res.json({ data: req.user });
}
