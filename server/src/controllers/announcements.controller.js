import { matchedData } from 'express-validator';
import { Announcement } from '../models/Announcement.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';
import { ACCOUNT_STATUS, PUBLISH_STATUS, ROLES } from '../constants/statusValues.js';

// The audience "coordinator" also covers the dean and chairperson (same as the front end).
const rolesFor = (audience) =>
    audience.includes(ROLES.COORDINATOR) ? [...audience, ROLES.DEAN, ROLES.CHAIRPERSON] : audience;

// Sends one notification to every active user in the announcement's audience (not the author).
// Called only the first time an announcement is published. Returns how many people were notified.
async function notifyAudience(announcement, author) {
    const readers = await User.find({
        role: { $in: rolesFor(announcement.audience) },
        status: ACCOUNT_STATUS.ACTIVE,
        ...(author ? { _id: { $ne: author._id } } : {}),
    }).select('_id');
    if (readers.length) {
        await Notification.insertMany(readers.map((u) => ({
            user: u._id,
            title: `New announcement: ${announcement.title}`.slice(0, 150),
            body: announcement.body.slice(0, 140),
            link: '/announcements',
        })));
    }
    await recordAudit({ actor: author, action: 'announcement_published', detail: announcement.title });
    return readers.length;
}

// GET /api/announcements?status=published&audience=student
export async function listAnnouncements(req, res) {
    const { status, audience } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (status) filter.status = status;
    if (audience) filter.audience = audience;

    const items = await Announcement.find(filter).sort({ createdAt: -1 });
    res.json({ data: items, total: items.length });
}

// GET /api/announcements/:id
export async function getAnnouncement(req, res) {
    const item = await Announcement.findById(req.params.id);
    if (!item) throw ApiError.notFound('Announcement not found');
    res.json({ data: item });
}

// POST /api/announcements
export async function createAnnouncement(req, res) {
    const fields = matchedData(req, { locations: ['body'] }); // only the fields we validated
    if (fields.status === PUBLISH_STATUS.PUBLISHED) fields.publishedAt = new Date();

    const item = await Announcement.create(fields);
    const notified = item.status === PUBLISH_STATUS.PUBLISHED ? await notifyAudience(item, req.user) : 0;
    res.status(201).json({ data: item, notified });
}

// PATCH /api/announcements/:id
export async function updateAnnouncement(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Announcement.findById(req.params.id);
    if (!item) throw ApiError.notFound('Announcement not found');

    // publishedAt is set the first time it is published, never by the client.
    const firstPublish = fields.status === PUBLISH_STATUS.PUBLISHED && !item.publishedAt;
    if (firstPublish) fields.publishedAt = new Date();

    item.set(fields);
    await item.save(); // runs the schema validation again
    // Publishing again after an archive does not notify everyone a second time.
    const notified = firstPublish ? await notifyAudience(item, req.user) : 0;
    res.json({ data: item, notified });
}

// DELETE /api/announcements/:id
export async function deleteAnnouncement(req, res) {
    const item = await Announcement.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Announcement not found');
    res.status(204).end();
}
