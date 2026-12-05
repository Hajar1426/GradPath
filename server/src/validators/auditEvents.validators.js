import { query } from 'express-validator';

export const listAuditRules = [
    query('action').optional().isString().trim().isLength({ max: 60 }),
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 200 }).toInt(),
];
