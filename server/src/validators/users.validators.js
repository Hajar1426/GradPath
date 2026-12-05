import { body, param, query } from 'express-validator';
import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';

const roles = Object.values(ROLES);
const idRule = param('id').isMongoId().withMessage('This user id is not valid.');

export const listUsersRules = [
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('role').optional().isIn(roles).withMessage('Unknown role.'),
    query('status').optional().isIn(Object.values(ACCOUNT_STATUS)).withMessage('Unknown status.'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 200 }).toInt(),
];

export const createUserRules = [
    body('role').isIn(roles).withMessage('Choose a role.'),
    // A student's name comes from the approved list, so the name is only required for other roles.
    body('name')
        .if((_value, { req }) => req.body.role !== ROLES.STUDENT)
        .isString().withMessage('Enter the full name.').bail()
        .trim().notEmpty().withMessage('Enter the full name.').bail()
        .isLength({ max: 100 }).withMessage('The name is too long.'),
    body('email')
        .isString().withMessage('Enter your university email.').bail()
        .trim().notEmpty().withMessage('Enter your university email.').bail()
        .matches(/^[^\s@]+@kfupm\.edu\.sa$/i).withMessage('Use your university email ending in @kfupm.edu.sa.'),
    body('password')
        .isString().withMessage('Use at least 8 characters.').bail()
        .isLength({ min: 8, max: 128 }).withMessage('Use at least 8 characters.'),
];

export const updateUserRules = [
    idRule,
    body('role').optional().isIn(roles).withMessage('Unknown role.'),
    // Only these two can be set by hand. "pending" turns into "active" when the person opens their activation link.
    body('status').optional().isIn([ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.DISABLED]).withMessage('Status must be active or disabled.'),
    body().custom((_value, { req }) => req.body.role !== undefined || req.body.status !== undefined)
        .withMessage('Send a role or a status to change.'),
];

export const userIdRules = [idRule];
