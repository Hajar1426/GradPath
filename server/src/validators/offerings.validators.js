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

// optional = true for PATCH (send only the fields you change)
const fieldRules = (optional) => {
    const opt = (chain) => (optional ? chain.optional() : chain);
    return [
        // Accepts "ics553" and saves "ICS 553", like the editor page.
        opt(body('courseCode'))
            .isString().withMessage('Course code is required').bail()
            .customSanitizer(normalizeCourseCode)
            .matches(COURSE_CODE_PATTERN).withMessage('Enter a course code like ICS 553'),
                body('title').optional() // ignored: the title comes from the course catalog
            .isString().withMessage('Course title is required').bail()
            .trim().notEmpty().withMessage('Course title is required').bail()
            .isLength({ max: 150 }).withMessage('Course title is too long (150 max)'),
        opt(body('term'))
            .isString().withMessage('Term is required').bail()
            .trim().matches(TERM_PATTERN).withMessage('Enter a 3-digit term, like 261'),
        // "1" becomes "01"
        body('section').optional()
            .isString().withMessage('Section must be text, like "01"').bail()
            .trim().matches(/^\d{1,2}$/).withMessage('Enter a section number, like 01').bail()
            .customSanitizer((v) => v.padStart(2, '0')),
        body('area').optional()
            .isString().bail().toUpperCase()
            .isIn(OFFERING_AREAS).withMessage(`Area must be one of: ${OFFERING_AREAS.join(', ')}`),
        body('instructor').optional()
            .isString().withMessage('Instructor must be text').bail()
            .trim().isLength({ max: 100 }).withMessage('Instructor is too long (100 max)'),
        // "Tue Sun" becomes "Sun Tue". Empty means not scheduled yet.
        body('days').optional()
            .isString().withMessage('Days must be text, like "Sun Tue"').bail()
            .custom((v) => normalizeDays(v) !== null).withMessage('Days can only be Sun, Mon, Tue, Wed, Thu').bail()
            .customSanitizer(normalizeDays),
        body('time').optional()
            .isString().withMessage('Time must be text, like "08:00-09:15"').bail()
            .trim().custom(isValidTimeRange).withMessage('Time should look like 08:00-09:15, and the end must be after the start'),
        body('seats').optional()
            .isInt({ min: 0, max: MAX_SEATS }).withMessage(`Enter a whole number of seats from 0 to ${MAX_SEATS}`).toInt(),
        body('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
        // Days and time go together: both set, or both empty.
        body().custom((b) => {
            const hasDays = typeof b.days === 'string' && b.days.trim() !== '';
            const hasTime = typeof b.time === 'string' && b.time.trim() !== '';
            if ('days' in b && 'time' in b && hasDays !== hasTime) {
                throw new Error('Set both days and time, or leave both empty');
            }
            return true;
        }),
    ];
};

export const createRules = fieldRules(false);
export const updateRules = [
    ...idRule,
    ...fieldRules(true),
    body().custom((b) => b && Object.keys(b).length > 0).withMessage('Send at least one field to change'),
];
