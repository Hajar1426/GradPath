import { matchedData } from 'express-validator';
import { CapacityOverride } from '../models/CapacityOverride.js';

// GET /api/capacity-overrides?advisorId=adv-4 (newest first)
export async function listOverrides(req, res) {
    const filter = matchedData(req, { locations: ['query'] });
    const items = await CapacityOverride.find(filter).sort({ createdAt: -1 });
    res.json({ data: items, total: items.length });
}

// POST /api/capacity-overrides
// The history is a log: there is no PATCH or DELETE. To undo an override, add a "removed" line.
export async function createOverride(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    if (fields.action === 'removed') {
        delete fields.value; // a removal has no value or reason
        delete fields.reason;
    }
    const item = await CapacityOverride.create(fields);
    res.status(201).json({ data: item });
}