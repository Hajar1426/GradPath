import { matchedData } from 'express-validator';
import { Resource } from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';

// GET /api/resources?status=published&type=guide&course=Common
export async function listResources(req, res) {
    const filter = matchedData(req, { locations: ['query'] }); // only status, type, course
    const items = await Resource.find(filter).sort({ updatedAt: -1 });
    res.json({ data: items, total: items.length });
}

// GET /api/resources/:id
export async function getResource(req, res) {
    const item = await Resource.findById(req.params.id);
    if (!item) throw ApiError.notFound('Resource not found');
    res.json({ data: item });
}

// POST /api/resources
export async function createResource(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    if (/^https?:\/\//.test(fields.url)) fields.fileName = ''; // a website link has no file name
    const item = await Resource.create(fields);
    res.status(201).json({ data: item });
}

// PATCH /api/resources/:id (also used to publish and archive: { "status": "published" })
export async function updateResource(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Resource.findById(req.params.id);
    if (!item) throw ApiError.notFound('Resource not found');

    if (fields.url && /^https?:\/\//.test(fields.url)) fields.fileName = '';
    item.set(fields);
    await item.save(); // runs the model's rules again
    res.json({ data: item });
}

// DELETE /api/resources/:id
export async function deleteResource(req, res) {
    const item = await Resource.findByIdAndDelete(req.params.id);
    if (!item) throw ApiError.notFound('Resource not found');
    res.status(204).end();
}