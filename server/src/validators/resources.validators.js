import { body, param, query } from 'express-validator';
import { PUBLISH_STATUS } from '../constants/statusValues.js';
import { COURSE_PATTERN, RESOURCE_TYPES, RESOURCE_URL_PATTERN } from '../constants/resources.js';

const statuses = Object.values(PUBLISH_STATUS);

// The :id in the URL must be a MongoDB id
export const idRule = [param('id').isMongoId().withMessage('Invalid resource id')];

// Filters in the URL: /api/resources?status=published&type=guide&course=Common
export const listRules = [
    query('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
    query('type').optional().isIn(RESOURCE_TYPES).withMessage(`type must be one of: ${RESOURCE_TYPES.join(', ')}`),
    query('course').optional().matches(COURSE_PATTERN).withMessage('course must be "Common" or a code like "ICS 553"'),
];

// optional = true for PATCH (send only the fields you change)
const fieldRules = (optional) => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    return [
                body('title').optional() // ignored: the title comes from the course catalog
            .isString().withMessage('Title is required').bail()
            .trim().notEmpty().withMessage('Title is required').bail()
            .isLength({ max: 150 }).withMessage('Title is too long (150 max)'),
        opt(body('type')).isIn(RESOURCE_TYPES).withMessage(`type must be one of: ${RESOURCE_TYPES.join(', ')}`),
        opt(body('course'))
            .isString().withMessage('Course is required').bail()
            .trim().matches(COURSE_PATTERN).withMessage('Course must be "Common" or a code like "ICS 553"'),
        opt(body('url'))
            .isString().withMessage('Add a link').bail()
            .trim().matches(RESOURCE_URL_PATTERN).withMessage('Enter a full link starting with https://'),
        body('fileName').optional().isString().trim().isLength({ max: 255 }).withMessage('File name is too long'),
        body('description').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description is too long (1000 max)'),
        body('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
    ];
};

export const createRules = fieldRules(false);
export const updateRules = [...idRule, ...fieldRules(true)];
