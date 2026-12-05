import { body, param, query } from 'express-validator';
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
// PATCH /api/course-authorizations/:id/decision   { "decision": "approved" | "rejected", "note": "..." }
// A rejection needs a note, so the student knows why. An approval note is optional.
export const decisionRules = [
    param('id').isMongoId().withMessage('Invalid request id'),
    body('decision').isIn([AUTHORIZATION_STATUS.APPROVED, AUTHORIZATION_STATUS.REJECTED])
        .withMessage('decision must be approved or rejected'),
    body('note').optional({ values: 'null' })
        .isString().withMessage('Note must be text').bail()
        .trim().isLength({ max: 500 }).withMessage('Note is too long (500 max)'),
    body('note').custom((note, { req }) => {
        if (req.body.decision === AUTHORIZATION_STATUS.REJECTED && !String(note ?? '').trim()) {
            throw new Error('Write a reason for the rejection');
        }
        return true;
    }),
];
