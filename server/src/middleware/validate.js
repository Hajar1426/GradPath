import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

// Put this after a list of express-validator rules. If any rule failed, it stops with 400.
export function validate(req, _res, next) {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
    next(ApiError.badRequest('Some fields are not valid', details));
}
