import { param, query } from 'express-validator';
import { COURSE_CODE_PATTERN, OFFERING_AREAS, normalizeCourseCode } from '../constants/offerings.js';

// GET /api/courses?area=A&search=security
export const listRules = [
    query('area').optional().toUpperCase().isIn(OFFERING_AREAS).withMessage(`area must be one of: ${OFFERING_AREAS.join(', ')}`),
    query('search').optional().isString().trim().isLength({ max: 100 }).withMessage('search is too long (100 max)'),
];

// GET /api/courses/ICS%20553  (also accepts "ics553")
export const codeRule = [
    param('code').customSanitizer(normalizeCourseCode).matches(COURSE_CODE_PATTERN).withMessage('Course code should look like ICS 553'),
];