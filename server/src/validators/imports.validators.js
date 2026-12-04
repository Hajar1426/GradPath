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
];