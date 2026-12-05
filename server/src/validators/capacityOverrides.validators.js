import { body, query } from 'express-validator';
import { AVAILABILITY } from '../constants/statusValues.js';
import { OVERRIDE_ACTIONS } from '../constants/capacityOverrides.js';

const values = Object.values(AVAILABILITY);
const isSet = body('action').equals('set'); // the rules below run only when action is "set"

export const listRules = [
    query('advisorId').optional().isString().trim().notEmpty().withMessage('advisorId cannot be empty'),
];

export const createRules = [
    body('advisorId')
        .isString().withMessage('advisorId is required').bail()
        .trim().notEmpty().withMessage('advisorId is required'),
    body('action').isIn(OVERRIDE_ACTIONS).withMessage(`action must be one of: ${OVERRIDE_ACTIONS.join(', ')}`),
    body('value').if(isSet).isIn(values).withMessage(`value must be one of: ${values.join(', ')}`),
    body('reason')
        .if(isSet)
        .isString().withMessage('Write a reason for the override').bail()
        .trim().notEmpty().withMessage('Write a reason for the override').bail()
        .isLength({ max: 500 }).withMessage('Reason is too long (500 max)'),
    body('by').optional().isString().trim(),
];