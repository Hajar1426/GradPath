import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

const VIEW_ONLY_ROLES = [ROLES.DEAN, ROLES.CHAIRPERSON];
const READ_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// 1. Use this first on any route that needs a signed-in user.
//    It reads "Authorization: Bearer <token>", finds the user, and puts them in req.user.
export async function requireAuth(req, _res, next) {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

    let payload;
    try {
        payload = verifyToken(token);
    } catch {
        throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }

    // Looking the user up on every request means a disabled account stops working at once.
    const user = await User.findById(payload.sub);
    if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
        throw ApiError.unauthorized('This account cannot be used. Please sign in again.');
    }
    req.user = user;
    next();
}

// 2. Use this after requireAuth to allow only some roles: requireRole('coordinator', 'admin').
export function requireRole(...roles) {
    return (req, _res, next) => {
        if (!roles.includes(req.user.role)) throw ApiError.forbidden();
        next();
    };
}

// 3. Dean and chairperson can read everything but change nothing.
//    Use it on any router that has POST, PATCH or DELETE: router.use(requireAuth, blockViewOnlyChanges).
export function blockViewOnlyChanges(req, _res, next) {
    if (VIEW_ONLY_ROLES.includes(req.user.role) && !READ_METHODS.includes(req.method)) {
        throw ApiError.forbidden('View-only accounts cannot make changes');
    }
    next();
}
