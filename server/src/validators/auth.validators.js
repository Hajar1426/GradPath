import { body } from 'express-validator';

// Same two messages as the sign-in form on the front end (src/utils/emailRules.js).
export const loginRules = [
    body('email')
        .isString().withMessage('Enter your university email.').bail()
        .trim().notEmpty().withMessage('Enter your university email.').bail()
        .matches(/^[^\s@]+@kfupm\.edu\.sa$/i).withMessage('Use your university email ending in @kfupm.edu.sa.'),
    body('password')
        .isString().withMessage('Enter your password.').bail()
        .notEmpty().withMessage('Enter your password.'),
];
