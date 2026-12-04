import { matchedData } from 'express-validator';
import { Announcement } from '../models/Announcement.js';
import { ApiError } from '../utils/ApiError.js';
import { PUBLISH_STATUS } from '../constants/statusValues.js';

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
    res.status(201).json({ data: item });
}

// PATCH /api/announcements/:id
export async function updateAnnouncement(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Announcement.findById(req.params.id);
    if (!item) throw ApiError.notFound('Announcement not found');

    // publishedAt is set the first time it is published, never by the client.
    if (fields.status === PUBLISH_STATUS.PUBLISHED && !item.publishedAt) fields.publishedAt = new Date();

    item.set(fields);
    await item.save(); // runs the schema validation again
    res.json({ data: item });
}

// DELETE /api/announcements/:id
export async function deleteAnnouncement(req, res) {
    const item = await Announcement.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Announcement not found');
    res.status(204).end();
}
