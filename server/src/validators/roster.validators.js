import { body, param, query } from 'express-validator';
import { DEGREE, STUDY_LOAD } from '../constants/statusValues.js';

const degrees = Object.values(DEGREE);
const studyLoads = ['', ...Object.values(STUDY_LOAD)];
const idRule = param('id').isMongoId().withMessage('This roster id is not valid.');

export const listRosterRules = [
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('degree').optional().isIn(degrees).withMessage('Unknown degree.'),
    query('hasAccount').optional().isBoolean().toBoolean(),
    query('flagged').optional().isBoolean().toBoolean(), // students missing from the latest import
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 500 }).toInt(),
];

// The front end reads the sheet and checks it, then sends clean rows. The server checks them again.
export const importRosterRules = [
    body('rows').isArray({ min: 1, max: 2000 }).withMessage('Send between 1 and 2000 rows.'),
    body('rows.*.name').isString().trim().notEmpty().withMessage('Name is missing').isLength({ max: 100 }),
    body('rows.*.email').isString().trim().matches(/^[^\s@]+@kfupm\.edu\.sa$/i).withMessage('Email is not a university email'),
    body('rows.*.degree').isIn(degrees).withMessage('Unknown degree'),
    body('rows.*.studentNumber').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
    body('rows.*.nationality').optional({ values: 'falsy' }).isString().trim().isLength({ max: 60 }),
    body('rows.*.studyLoad').optional({ values: 'falsy' }).isIn(studyLoads).withMessage('Unknown study load'),
];

export const updateRosterRules = [
    idRule,
    body('name').optional().isString().trim().notEmpty().withMessage('Enter the full name.').isLength({ max: 100 }),
    body('degree').optional().isIn(degrees).withMessage('Unknown degree.'),
    body('studentNumber').optional().isString().trim().isLength({ max: 20 }),
    body('nationality').optional().isString().trim().isLength({ max: 60 }),
    body('studyLoadOverride').optional().isIn(studyLoads).withMessage('Unknown study load.'),
    body().custom((_v, { req }) => Object.keys(req.body).length > 0).withMessage('Send at least one field to change.'),
];

export const rosterIdRules = [idRule];
