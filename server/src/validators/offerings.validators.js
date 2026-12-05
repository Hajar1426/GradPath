import { body, param, query } from 'express-validator';
import { PUBLISH_STATUS } from '../constants/statusValues.js';
import {
    COURSE_CODE_PATTERN,
    MAX_SEATS,
    OFFERING_AREAS,
    TERM_PATTERN,
    isValidTimeRange,
    normalizeCourseCode,
    normalizeDays,
} from '../constants/offerings.js';

const statuses = Object.values(PUBLISH_STATUS);

export const idRule = [param('id').isMongoId().withMessage('Invalid offering id')];

// GET /api/offerings?term=261&status=published&area=A&courseCode=ICS 553&search=ml
export const listRules = [
    query('term').optional().trim().matches(TERM_PATTERN).withMessage('term should be 3 digits, like 261'),
    query('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
    query('area').optional().toUpperCase().isIn(OFFERING_AREAS).withMessage(`area must be one of: ${OFFERING_AREAS.join(', ')}`),
    query('courseCode').optional().customSanitizer(normalizeCourseCode).matches(COURSE_CODE_PATTERN).withMessage('courseCode should look like ICS 553'),
    query('search').optional().isString().trim().isLength({ max: 100 }),
];

// optional = true for PATCH (send only the fields you change).
// at = 'rows.*.' checks every row of an import with the same rules.
const fieldRules = (optional, at = '') => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    const field = (name) => body(at + name);
    const rules = [
        // Accepts "ics553" and saves "ICS 553", like the editor page.
        opt(field('courseCode'))
            .isString().withMessage('Course code is required').bail()
            .customSanitizer(normalizeCourseCode)
            .matches(COURSE_CODE_PATTERN).withMessage('Enter a course code like ICS 553'),
        // title and area may be sent but are ignored: the controller copies them from the course catalog.
        field('title').optional({ values: 'null' })
            .isString().withMessage('Course title must be text').bail()
            .trim().isLength({ max: 150 }).withMessage('Course title is too long (150 max)'),
        opt(field('term'))
            .isString().withMessage('Term is required').bail()
            .trim().matches(TERM_PATTERN).withMessage('Enter a 3-digit term, like 261'),
        // "1" becomes "01"
        field('section').optional()
            .isString().withMessage('Section must be text, like "01"').bail()
            .trim().matches(/^\d{1,2}$/).withMessage('Enter a section number, like 01').bail()
            .customSanitizer((v) => v.padStart(2, '0')),
        field('area').optional({ values: 'null' })
            .isString().bail().toUpperCase()
            .isIn(OFFERING_AREAS).withMessage(`Area must be one of: ${OFFERING_AREAS.join(', ')}`),
        field('instructor').optional()
            .isString().withMessage('Instructor must be text').bail()
            .trim().isLength({ max: 100 }).withMessage('Instructor is too long (100 max)'),
        // "Tue Sun" becomes "Sun Tue". Empty means not scheduled yet.
        field('days').optional()
            .isString().withMessage('Days must be text, like "Sun Tue"').bail()
            .custom((v) => normalizeDays(v) !== null).withMessage('Days can only be Sun, Mon, Tue, Wed, Thu').bail()
            .customSanitizer(normalizeDays),
        field('time').optional()
            .isString().withMessage('Time must be text, like "08:00-09:15"').bail()
            .trim().custom(isValidTimeRange).withMessage('Time should look like 08:00-09:15, and the end must be after the start'),
        field('seats').optional()
            .isInt({ min: 0, max: MAX_SEATS }).withMessage(`Enter a whole number of seats from 0 to ${MAX_SEATS}`).toInt(),
        // Days and time go together: both set, or both empty.
        (at ? body(at.slice(0, -1)) : body()).custom((b) => {
            const hasDays = typeof b.days === 'string' && b.days.trim() !== '';
            const hasTime = typeof b.time === 'string' && b.time.trim() !== '';
            if ('days' in b && 'time' in b && hasDays !== hasTime) {
                throw new Error('Set both days and time, or leave both empty');
            }
            return true;
        }),
    ];
    // An import never changes the status: new rows are drafts, updated rows keep theirs.
    if (!at) rules.push(body('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`));
    return rules;
};

export const createRules = fieldRules(false);
export const updateRules = [
    ...idRule,
    ...fieldRules(true),
    body().custom((b) => b && Object.keys(b).length > 0).withMessage('Send at least one field to change'),
];

// POST /api/offerings/import   body: { rows: [ { courseCode, title, term, section, ... } ] }
// The import page checks the sheet first. The server checks every row again.
export const importRules = [
    body('rows').isArray({ min: 1, max: 500 }).withMessage('Send between 1 and 500 rows').bail(),
    ...fieldRules(false, 'rows.*.'),
];
