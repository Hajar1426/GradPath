import { body, param, query } from 'express-validator';
import { PLAN_STATUS } from '../constants/statusValues.js';
import { COURSE_CODE_PATTERN, OFFERING_AREAS, TERM_PATTERN, normalizeCourseCode } from '../constants/offerings.js';
import { PLAN_DECISIONS, PROGRAMS, TERM_TYPES } from '../constants/planning.js';

const programs = Object.values(PROGRAMS);

// POST /api/degree-plans   { "program": "phd_computer_science", "majorArea": "A" }
export const createRules = [
    body('program').isIn(programs).withMessage(`program must be one of: ${programs.join(', ')}`),
    body('majorArea').optional({ values: 'null' })
        .isString().bail().toUpperCase()
        .isIn(OFFERING_AREAS).withMessage(`majorArea must be one of: ${OFFERING_AREAS.join(', ')}`),
];

// PATCH /api/degree-plans/mine   { "terms": [{ "term": "261", "type": "planned", "courses": ["ICS 557"] }] }
export const saveDraftRules = [
    body('terms').isArray({ max: 20 }).withMessage('terms must be a list (20 terms max)'),
    body('terms.*.term').isString().bail().trim()
        .matches(TERM_PATTERN).withMessage('Each term should be 3 digits, like 261'),
    body('terms.*.type').isIn(TERM_TYPES).withMessage(`Each term type must be one of: ${TERM_TYPES.join(', ')}`),
    body('terms.*.courses').isArray({ max: 10 }).withMessage('Each term needs a courses list (10 max)'),
    // Accepts "ics557" and saves "ICS 557".
    body('terms.*.courses.*').isString().bail()
        .customSanitizer(normalizeCourseCode)
        .matches(COURSE_CODE_PATTERN).withMessage('Course codes should look like ICS 553'),
    // Runs last, so it sees the cleaned-up values above.
    body('terms').custom((terms) => {
        const termNames = terms.map((t) => t.term);
        if (new Set(termNames).size !== termNames.length) throw new Error('A term appears twice in the plan');
        const codes = terms.flatMap((t) => t.courses ?? []);
        if (new Set(codes).size !== codes.length) throw new Error('A course appears twice in the plan');
        return true;
    }),
];


const planStatuses = Object.values(PLAN_STATUS);

export const idRule = [param('id').isMongoId().withMessage('Invalid degree plan id')];

// GET /api/degree-plans?status=submitted
export const listRules = [
    query('status').optional().isIn(planStatuses).withMessage(`status must be one of: ${planStatuses.join(', ')}`),
];

// POST /api/degree-plans/:id/decision   { "decision": "approved", "comment": "Looks good" }
export const decisionRules = [
    ...idRule,
    body('decision').isIn(PLAN_DECISIONS).withMessage(`decision must be one of: ${PLAN_DECISIONS.join(', ')}`),
    body('comment').optional()
        .isString().withMessage('comment must be text').bail()
        .trim().isLength({ max: 1000 }).withMessage('comment is too long (1000 max)'),
];