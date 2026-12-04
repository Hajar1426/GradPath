import { matchedData } from 'express-validator';
import { ImportRecord } from '../models/ImportRecord.js';
import { ApiError } from '../utils/ApiError.js';

// GET /api/imports?kind=students (newest first)
export async function listImports(req, res) {
    const filter = matchedData(req, { locations: ['query'] });
    const items = await ImportRecord.find(filter).sort({ createdAt: -1 });
    res.json({ data: items, total: items.length });
}

// GET /api/imports/:id
export async function getImport(req, res) {
    const item = await ImportRecord.findById(req.params.id);
    if (!item) throw ApiError.notFound('Import not found');
    res.json({ data: item });
}

// POST /api/imports
// The history is a log: there is no PATCH or DELETE.
export async function createImport(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await ImportRecord.create(fields);
    res.status(201).json({ data: item });
}