import { body, param, query } from 'express-validator';

export const idRule = [param('id').isMongoId().withMessage('Invalid advisor id')];

// GET /api/advisors?department=ICS
export const listRules = [
    query('department').optional().isString().trim().isLength({ max: 20 }).withMessage('department is too long'),
];

// A required text field: present, a string, not blank, not too long. bail() stops at the first error.
const text = (chain, label, max) =>
    chain
        .isString().withMessage(`${label} is required`).bail()
        .trim().notEmpty().withMessage(`${label} is required`).bail()
        .isLength({ max }).withMessage(`${label} is too long (${max} max)`);

// An optional text field: may be left out, but if sent it must be text and not too long.
const optionalText = (field, label, max) =>
    body(field)
        .optional()
        .isString().withMessage(`${label} must be text`).bail()
        .trim()
        .isLength({ max }).withMessage(`${label} is too long (${max} max)`);

// A list of short texts, like researchAreas or courses.
const textList = (field, label, max) => [
    body(field).optional().isArray().withMessage(`${label} must be a list`),
    body(`${field}.*`).isString().withMessage(`Each ${label} must be text`).bail()
        .trim().notEmpty().withMessage(`${label} cannot be empty`).bail()
        .isLength({ max }).withMessage(`Each ${label} is too long (${max} max)`),
];

// optional = true for PATCH (send only the fields you change)
const fieldRules = (optional) => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    return [
        text(opt(body('name')), 'Name', 100),
        opt(body('email'))
            .isString().withMessage('Email is required').bail()
            .trim().toLowerCase()
            .matches(/^[^\s@]+@kfupm\.edu\.sa$/).withMessage('Use a university email ending in @kfupm.edu.sa'),
        text(opt(body('department')), 'Department', 20),
        optionalText('title', 'Title', 100),
        optionalText('degree', 'Degree', 150),
        optionalText('office', 'Office', 50),
        optionalText('officeHours', 'Office hours', 100),
        optionalText('bio', 'Bio', 2000),
        ...textList('researchAreas', 'research area', 100),
        ...textList('courses', 'course', 20),
        body('capacity').optional()
            .isInt({ min: 0, max: 20 }).withMessage('Capacity must be a whole number from 0 to 20')
            .toInt(),
        // May be left out, sent as null (to unlink), or a valid id.
        body('userId').optional()
            .custom((v) => v === null || (typeof v === 'string' && /^[a-f\d]{24}$/i.test(v)))
            .withMessage('Invalid user id'),
    ];
};

export const createRules = fieldRules(false);
export const updateRules = [...idRule, ...fieldRules(true)];