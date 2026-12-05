import { body, param } from 'express-validator';

const UNIVERSITY_EMAIL = /^[^\s@]+@kfupm\.edu\.sa$/i;

// Same messages as the forms on the front end (src/utils/emailRules.js).
const emailRule = body('email')
    .isString().withMessage('Enter your university email.').bail()
    .trim().notEmpty().withMessage('Enter your university email.').bail()
    .matches(UNIVERSITY_EMAIL).withMessage('Use your university email ending in @kfupm.edu.sa.');

const newPasswordRules = [
    body('password')
        .isString().withMessage('Use at least 8 characters.').bail()
        .isLength({ min: 8, max: 128 }).withMessage('Use at least 8 characters.'),
    body('confirm')
        .custom((value, { req }) => value === req.body.password).withMessage('The passwords do not match.'),
];

const codeRule = param('code').matches(/^[0-9a-f]{48}$/i).withMessage('This link is not valid.');

export const loginRules = [
    emailRule,
    body('password').isString().withMessage('Enter your password.').bail().notEmpty().withMessage('Enter your password.'),
];
export const signUpRules = [emailRule, ...newPasswordRules];
export const codeRules = [codeRule];
export const forgotRules = [emailRule];
export const resetRules = [codeRule, ...newPasswordRules];
