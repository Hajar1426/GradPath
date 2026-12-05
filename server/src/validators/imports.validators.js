import { body, param, query } from 'express-validator';
import { IMPORT_KINDS } from '../constants/imports.js';

// A count must be a whole number, 0 or more
const countRule = (field) =>
    body(field).optional().isInt({ min: 0 }).withMessage(`${field} must be a whole number, 0 or more`).toInt();

export const idRule = [param('id').isMongoId().withMessage('Invalid import id')];

export const listRules = [
    query('kind').optional().isIn(IMPORT_KINDS).withMessage(`kind must be one of: ${IMPORT_KINDS.join(', ')}`),
];

export const createRules = [
    body('fileName')
        .isString().withMessage('File name is required').bail()
        .trim().notEmpty().withMessage('File name is required').bail()
        .isLength({ max: 255 }).withMessage('File name is too long'),
    body('kind').isIn(IMPORT_KINDS).withMessage(`kind must be one of: ${IMPORT_KINDS.join(', ')}`),
    body('summary').optional().isObject().withMessage('summary must be an object'),
    countRule('summary.new'),
    countRule('summary.updated'),
    countRule('summary.duplicate'),
    countRule('summary.invalid'),
    countRule('notInSheet'),
    body('issues').optional().isArray({ max: 2000 }).withMessage('issues must be a list (2000 rows at most)'),
    body('issues.*.rowNumber').isInt({ min: 1 }).withMessage('rowNumber must be a whole number, 1 or more').toInt(),
    body('issues.*.status').isIn(['invalid', 'duplicate']).withMessage('status must be invalid or duplicate'),
    body('issues.*.problems').optional().isArray({ max: 20 }).withMessage('problems must be a list'),
    body('issues.*.problems.*').isString().trim().isLength({ max: 300 }).withMessage('A problem is too long (300 max)'),
];