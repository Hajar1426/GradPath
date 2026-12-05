import { matchedData } from 'express-validator';
import { Student } from '../models/Student.js';
import { Advisor } from '../models/Advisor.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../constants/statusValues.js';

// The advisor profile linked to the signed-in advisor account (or 403 if there is none).
async function myAdvisorId(user) {
    const advisor = await Advisor.findOne({ userId: user._id });
    if (!advisor) throw ApiError.forbidden('No advisor profile is linked to this account');
    return advisor._id;
}

// GET /api/students?advisorId=...
// An advisor only ever sees their own students. Coordinator, admin, dean and chairperson see everyone.
export async function listStudents(req, res) {
    const { advisorId } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (req.user.role === ROLES.ADVISOR) filter.advisorId = await myAdvisorId(req.user);
    else if (advisorId) filter.advisorId = advisorId;

    const items = await Student.find(filter).sort({ name: 1 });
    res.json({ data: items, total: items.length });
}

// GET /api/students/me  (the signed-in student's own record)
export async function getMyRecord(req, res) {
    const item = await Student.findOne({ userId: req.user._id });
    if (!item) throw ApiError.notFound('No advising record for this account yet');
    res.json({ data: item });
}

// GET /api/students/:id
export async function getStudent(req, res) {
    const item = await Student.findById(req.params.id);
    if (!item) throw ApiError.notFound('Student not found');

    // An advisor may only open their own students. Someone else's counts as not found.
    if (req.user.role === ROLES.ADVISOR) {
        const mine = await myAdvisorId(req.user);
        if (String(item.advisorId) !== String(mine)) throw ApiError.notFound('Student not found');
    }
    res.json({ data: item });
}

// The advisor being assigned must exist.
async function checkAdvisor(advisorId) {
    if (advisorId && !(await Advisor.exists({ _id: advisorId }))) {
        throw ApiError.badRequest('Some fields are not valid', [{ field: 'advisorId', message: 'Advisor not found' }]);
    }
}

// POST /api/students  (coordinator or admin)
export async function createStudent(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    await checkAdvisor(fields.advisorId);
    const item = await Student.create(fields);
    res.status(201).json({ data: item });
}

// PATCH /api/students/:id  (coordinator or admin, e.g. to assign an advisor)
export async function updateStudent(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Student.findById(req.params.id);
    if (!item) throw ApiError.notFound('Student not found');
    await checkAdvisor(fields.advisorId);

    item.set(fields);
    await item.save();
    res.json({ data: item });
}

// DELETE /api/students/:id  (coordinator or admin)
export async function deleteStudent(req, res) {
    const item = await Student.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Student not found');
    res.status(204).end();
}