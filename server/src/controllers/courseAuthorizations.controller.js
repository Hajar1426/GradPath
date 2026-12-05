import { matchedData } from 'express-validator';
import { CourseAuthorization } from '../models/CourseAuthorization.js';
import { Course } from '../models/Course.js';
import { ApiError } from '../utils/ApiError.js';

// POST /api/course-authorizations   (student)
export async function createRequest(req, res) {
    const { courseCode, term, reason } = matchedData(req, { locations: ['body'] });
    if (!(await Course.exists({ code: courseCode }))) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: 'courseCode', message: `${courseCode} is not in the course catalog` },
        ]);
    }
    // A second pending request for the same course and term ends as 409 (unique index, see errorHandler).
    const item = await CourseAuthorization.create({ studentId: req.user.id, courseCode, term, reason });
    res.status(201).json({ data: item });
}

// GET /api/course-authorizations/mine   (student, newest first)
export async function listMine(req, res) {
    const items = await CourseAuthorization.find({ studentId: req.user.id }).sort({ requestedAt: -1 });
    res.json({ data: items, total: items.length });
}

// GET /api/course-authorizations?status=pending   (coordinator and view-only roles)
export async function listRequests(req, res) {
    const { status } = matchedData(req, { locations: ['query'] });
    const items = await CourseAuthorization.find(status ? { status } : {})
        .populate('studentId', 'name email')
        .sort({ requestedAt: -1 });
    res.json({ data: items, total: items.length });
}