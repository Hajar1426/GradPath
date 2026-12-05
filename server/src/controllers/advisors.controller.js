import { matchedData } from 'express-validator';
import { Advisor } from '../models/Advisor.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../constants/statusValues.js';

// GET /api/advisors?department=ICS
export async function listAdvisors(req, res) {
    const { department } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (department) filter.department = department;

    const items = await Advisor.find(filter).sort({ name: 1 });
    res.json({ data: items, total: items.length });
}

// GET /api/advisors/me  (the signed-in advisor's own profile)
export async function getMyProfile(req, res) {
    const item = await Advisor.findOne({ userId: req.user._id });
    if (!item) throw ApiError.notFound('No advisor profile is linked to this account');
    res.json({ data: item });
}

// GET /api/advisors/:id
export async function getAdvisor(req, res) {
    const item = await Advisor.findById(req.params.id);
    if (!item) throw ApiError.notFound('Advisor not found');
    res.json({ data: item });
}

// POST /api/advisors  (coordinator or admin)
export async function createAdvisor(req, res) {
    const fields = matchedData(req, { locations: ['body'] }); // only the fields we validated
    const item = await Advisor.create(fields);
    res.status(201).json({ data: item });
}

// PATCH /api/advisors/:id  (coordinator, admin, or the advisor editing their own profile)
export async function updateAdvisor(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Advisor.findById(req.params.id);
    if (!item) throw ApiError.notFound('Advisor not found');

    if (req.user.role === ROLES.ADVISOR) {
        // An advisor may only edit their own profile...
        if (String(item.userId) !== String(req.user._id)) {
            throw ApiError.forbidden('You can only edit your own profile');
        }
        // ...and cannot change the fields the coordinator manages.
        delete fields.userId;
        delete fields.capacity;
        delete fields.email;
    }

    item.set(fields);
    await item.save(); // runs the schema validation again
    res.json({ data: item });
}

// DELETE /api/advisors/:id  (coordinator or admin)
export async function deleteAdvisor(req, res) {
    const item = await Advisor.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Advisor not found');
    res.status(204).end();
}