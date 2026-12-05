import { matchedData } from 'express-validator';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';

// Every route here works only on the signed-in user's own notifications.

// GET /api/notifications?unread=true   -> { data: [...], total, unread }
export async function listMine(req, res) {
    const { unread } = matchedData(req, { locations: ['query'] });
    const filter = { user: req.user._id };
    if (unread) filter.read = false;
    const [data, unreadCount] = await Promise.all([
        Notification.find(filter).sort({ createdAt: -1 }).limit(200),
        Notification.countDocuments({ user: req.user._id, read: false }),
    ]);
    res.json({ data, total: data.length, unread: unreadCount });
}

// PATCH /api/notifications/:id/read
export async function markRead(req, res) {
    const note = await Notification.findOneAndUpdate(
        { _id: matchedData(req).id, user: req.user._id }, // someone else's notification counts as not found
        { read: true },
        { returnDocument: 'after' },
    );
    if (!note) throw ApiError.notFound('Notification not found');
    res.json({ data: note });
}

// POST /api/notifications/read-all
export async function markAllRead(req, res) {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.status(204).end();
}
