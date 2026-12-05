import { matchedData } from 'express-validator';
import { CourseAuthorization } from '../models/CourseAuthorization.js';
import { Course } from '../models/Course.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';
import { AUTHORIZATION_STATUS } from '../constants/statusValues.js';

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

// PATCH /api/course-authorizations/:id/decision   (coordinator)
// Records the decision only: approving never registers the student or changes a seat.
export async function decideRequest(req, res) {
    const { decision, note = '' } = matchedData(req, { locations: ['body'] });
    const item = await CourseAuthorization.findById(req.params.id);
    if (!item) throw ApiError.notFound('Request not found');
    // A request is decided once (also stops a double click or a second tab deciding again).
    if (item.status !== AUTHORIZATION_STATUS.PENDING) {
        throw ApiError.conflict(`This request was already ${item.status}`);
    }

    item.status = decision;
    item.note = note;
    item.decidedAt = new Date();
    item.decidedBy = req.user._id; // the signed-in coordinator, never what the client sends
    await item.save();

    const approved = decision === AUTHORIZATION_STATUS.APPROVED;
    await Notification.create({
        user: item.studentId,
        title: `Authorization ${approved ? 'approved' : 'rejected'}: ${item.courseCode}`,
        body: approved
            ? `Your authorization for ${item.courseCode} (term ${item.term}) was approved.${note ? ` Note: ${note}` : ''} You are not registered yet: continue in the university portal to register.`
            : `Your authorization for ${item.courseCode} (term ${item.term}) was not approved. Reason: ${note}`,
        link: '/student/plan',
    });
    await recordAudit({
        user: item.studentId,
        actor: req.user,
        action: approved ? 'authorization_approved' : 'authorization_rejected',
        detail: `${item.courseCode} term ${item.term}`,
    });

    // Same shape as the list: the student's name and email instead of only the id.
    await item.populate('studentId', 'name email');
    res.json({ data: item });
}
