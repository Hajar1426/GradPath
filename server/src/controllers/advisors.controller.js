import { matchedData } from 'express-validator';
import { Advisor } from '../models/Advisor.js';
import { Student } from '../models/Student.js';
import { ApiError } from '../utils/ApiError.js';
import { notify, recordAudit } from '../utils/audit.js';
import { ROLES } from '../constants/statusValues.js';

// GET /api/advisors?department=ICS
export async function listAdvisors(req, res) {
    const { department } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (department) filter.department = department;

    const items = await Advisor.find(filter).sort({ name: 1 });

    // How many students each advisor has, counted in one query. Students cannot list other students,
    // so the directory needs this number to show each advisor's availability.
    const counts = await Student.aggregate([
        { $match: { advisorId: { $in: items.map((a) => a._id) } } },
        { $group: { _id: '$advisorId', count: { $sum: 1 } } },
    ]);
    const countOf = new Map(counts.map((c) => [String(c._id), c.count]));
    const data = items.map((a) => ({ ...a.toJSON(), assignedCount: countOf.get(String(a._id)) ?? 0 }));

    res.json({ data, total: data.length });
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
    const assignedCount = await Student.countDocuments({ advisorId: item._id });
    res.json({ data: { ...item.toJSON(), assignedCount } });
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

    // The coordinator (or admin) changes the number of advisee slots (CCM Faculty, Member 4).
    const oldCapacity = item.capacity;
    const capacityChanged = fields.capacity !== undefined && fields.capacity !== oldCapacity;
    if (capacityChanged) {
        const assignedCount = await Student.countDocuments({ advisorId: item._id });
        if (fields.capacity < assignedCount) {
            throw ApiError.badRequest(
                `${item.name} already has ${assignedCount} advisees, so capacity cannot be less than ${assignedCount}`,
            );
        }
    }

    item.set(fields);
    await item.save(); // runs the schema validation again

    if (capacityChanged) {
        await recordAudit({
            user: item.userId,
            actor: req.user,
            action: 'advisor_capacity_updated',
            detail: `${item.name}: ${oldCapacity} → ${item.capacity} slots`,
        });
        if (item.userId) {
            await notify({
                user: item.userId,
                title: 'Your advisee slots were updated',
                body: `The coordinator changed your maximum number of advisees from ${oldCapacity} to ${item.capacity}.`,
                link: '/advisor/profile',
            });
        }
    }
    res.json({ data: item });
}

// DELETE /api/advisors/:id  (coordinator or admin)
export async function deleteAdvisor(req, res) {
    const item = await Advisor.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Advisor not found');
    res.status(204).end();
}