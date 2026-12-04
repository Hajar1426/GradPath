import { body, param, query } from 'express-validator';
import { PUBLISH_STATUS, ROLES } from '../constants/statusValues.js';
import { ANNOUNCEMENT_CATEGORIES } from '../constants/announcements.js';

const statuses = Object.values(PUBLISH_STATUS);
const roles = Object.values(ROLES);

export const idRule = [param('id').isMongoId().withMessage('Invalid announcement id')];

export const listRules = [
    query('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
    query('audience').optional().isIn(roles).withMessage(`audience must be one of: ${roles.join(', ')}`),
];

// A required text field: present, a string, not blank, not too long. bail() stops at the first error.
const text = (chain, label, max) =>
    chain
        .isString().withMessage(`${label} is required`).bail()
        .trim().notEmpty().withMessage(`${label} is required`).bail()
        .isLength({ max }).withMessage(`${label} is too long (${max} max)`);

// optional = true for PATCH (send only the fields you change)
const fieldRules = (optional) => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    return [
        text(opt(body('title')), 'Title', 150),
        text(opt(body('body')), 'Body', 5000),
        opt(body('audience')).isArray({ min: 1 }).withMessage('Choose at least one audience'),
        body('audience.*').isIn(roles).withMessage(`Each audience must be one of: ${roles.join(', ')}`),
        body('category').optional().isIn(ANNOUNCEMENT_CATEGORIES).withMessage(`category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}`),
        body('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
    ];
};

export const createRules = fieldRules(false);
export const updateRules = [...idRule, ...fieldRules(true)];
