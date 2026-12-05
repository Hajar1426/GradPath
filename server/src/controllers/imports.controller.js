import { matchedData } from 'express-validator';
import { ImportRecord } from '../models/ImportRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';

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
    fields.by = req.user?.name ?? ''; // who imported is the signed-in coordinator, not what the client sends
    const item = await ImportRecord.create(fields);
    // Offerings write their own audit line when they are saved (POST /api/offerings/import).
    if (item.kind === 'students') {
        await recordAudit({ actor: req.user, action: 'student_list_imported', detail: `${item.fileName}: ${item.summary.new} new, ${item.summary.updated} updated` });
    }
    res.status(201).json({ data: item });
}