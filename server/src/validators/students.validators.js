import { body, param, query } from 'express-validator';
import { DEGREE } from '../constants/statusValues.js';
import { PROGRAMS } from '../constants/planning.js';

const programs = Object.values(PROGRAMS);
const degrees = Object.values(DEGREE);

export const idRule = [param('id').isMongoId().withMessage('Invalid student id')];

// GET /api/students?advisorId=...
export const listRules = [
    query('advisorId').optional().isMongoId().withMessage('Invalid advisor id'),
];

const text = (chain, label, max) =>
    chain
        .isString().withMessage(`${label} is required`).bail()
        .trim().notEmpty().withMessage(`${label} is required`).bail()
        .isLength({ max }).withMessage(`${label} is too long (${max} max)`);

// optional = true for PATCH (send only the fields you change)
const fieldRules = (optional) => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    return [
        opt(body('userId')).isMongoId().withMessage('Invalid user id'),
        // May be left out, sent as null (to unassign), or a valid id.
        body('advisorId').optional()
            .custom((v) => v === null || (typeof v === 'string' && /^[a-f\d]{24}$/i.test(v)))
            .withMessage('Invalid advisor id'),
        text(opt(body('name')), 'Name', 100),
        opt(body('email'))
            .isString().withMessage('Email is required').bail()
            .trim().toLowerCase()
            .matches(/^[^\s@]+@kfupm\.edu\.sa$/).withMessage('Use a university email ending in @kfupm.edu.sa'),
        opt(body('studentNumber')).matches(/^\d{9}$/).withMessage('Student number must be 9 digits'),
        opt(body('program')).isIn(programs).withMessage(`program must be one of: ${programs.join(', ')}`),
        opt(body('degree')).isIn(degrees).withMessage(`degree must be one of: ${degrees.join(', ')}`),
        body('nationality').optional().isString().withMessage('Nationality must be text').bail()
            .trim().isLength({ max: 60 }).withMessage('Nationality is too long (60 max)'),
        opt(body('startTerm')).matches(/^\d{3}$/).withMessage('Start term must be 3 digits, like 251'),
    ];
};

export const createRules = fieldRules(false);
export const updateRules = [...idRule, ...fieldRules(true)];