import { matchedData } from 'express-validator';
import { AuditEvent } from '../models/AuditEvent.js';
import { User } from '../models/User.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/audit-events?action=&search=&page=&limit=   -> { data: [...], total }   (admin only)
// "search" matches the name or email of the account the event is about, or the detail text.
export async function listAuditEvents(req, res) {
    const { action, search, page = 1, limit = 50 } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (action) filter.action = action;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        const people = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).select('_id');
        filter.$or = [{ user: { $in: people.map((p) => p._id) } }, { detail: pattern }];
    }
    const [events, total] = await Promise.all([
        AuditEvent.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('user', 'name email')
            .populate('actor', 'name'),
        AuditEvent.countDocuments(filter),
    ]);
    res.json({ data: events, total });
}
