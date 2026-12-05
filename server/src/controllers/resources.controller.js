import { matchedData } from 'express-validator';
import { Resource } from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { PUBLISH_STATUS } from '../constants/statusValues.js';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '../middleware/upload.js';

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
// Only an archived resource can be deleted. Its uploaded file is removed too.
export async function deleteResource(req, res) {
    const item = await Resource.findById(req.params.id);
    if (!item) throw ApiError.notFound('Resource not found');
    if (item.status !== PUBLISH_STATUS.ARCHIVED) {
        throw ApiError.conflict('Archive the resource before deleting it');
    }

    await item.deleteOne();
    if (item.url.startsWith('/uploads/')) {
        const filePath = path.join(UPLOAD_DIR, path.basename(item.url));
        await fs.promises.unlink(filePath).catch(() => {}); // already gone is fine
    }
    res.status(204).end();
}

// POST /api/resources/upload (multipart/form-data, field "file")
// Saves the file and returns its url. Then create or update the resource with that url.
export function uploadResourceFile(req, res) {
    if (!req.file) throw ApiError.badRequest('Choose a file to upload (form field "file")');
    res.status(201).json({
        data: { url: `/uploads/${req.file.filename}`, fileName: req.file.originalname, size: req.file.size },
    });
}