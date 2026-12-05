import { body } from 'express-validator';

// Same rule and message as the Security settings page.
export const securityRules = [
    body('sessionTimeoutMinutes')
        .exists({ values: 'null' }).withMessage('Enter a number of minutes.').bail()
        .isInt({ min: 1, max: 120 }).withMessage('Use a number between 1 and 120.')
        .toInt(),
];

export const preferencesRules = [
    body('emailUpdates').optional().isBoolean().withMessage('Must be true or false.').toBoolean(),
    body('announcements').optional().isBoolean().withMessage('Must be true or false.').toBoolean(),
    body().custom((_v, { req }) => req.body.emailUpdates !== undefined || req.body.announcements !== undefined)
        .withMessage('Send at least one preference.'),
];

export const changePasswordRules = [
    body('current').isString().withMessage('Enter your current password.').bail().notEmpty().withMessage('Enter your current password.'),
    body('next')
        .isString().withMessage('Password must be at least 8 characters.').bail()
        .isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters.'),
    body('confirm').custom((value, { req }) => value === req.body.next).withMessage('Passwords do not match.'),
];
