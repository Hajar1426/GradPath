import { body, query } from 'express-validator';
import { AUTHORIZATION_STATUS } from '../constants/statusValues.js';
import { COURSE_CODE_PATTERN, TERM_PATTERN, normalizeCourseCode } from '../constants/offerings.js';

const statuses = Object.values(AUTHORIZATION_STATUS);

// POST /api/course-authorizations   { "courseCode": "ICS 571", "term": "261", "reason": "..." }
export const createRules = [
    body('courseCode').isString().withMessage('Course code is required').bail()
        .customSanitizer(normalizeCourseCode)
        .matches(COURSE_CODE_PATTERN).withMessage('Enter a course code like ICS 553'),
    body('term').isString().withMessage('Term is required').bail()
        .trim().matches(TERM_PATTERN).withMessage('Enter a 3-digit term, like 261'),
    body('reason').isString().withMessage('Reason is required').bail()
        .trim().isLength({ min: 10, max: 500 }).withMessage('Write a reason of 10 to 500 characters'),
];

// GET /api/course-authorizations?status=pending
export const listRules = [
    query('status').optional().isIn(statuses).withMessage(`status must be one of: ${statuses.join(', ')}`),
];