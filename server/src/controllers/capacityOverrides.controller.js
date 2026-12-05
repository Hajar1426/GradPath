import { matchedData } from 'express-validator';
import { CapacityOverride } from '../models/CapacityOverride.js';
import { recordAudit } from '../utils/audit.js';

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
    // "by" is the signed-in coordinator, never what the client sends.
    fields.by = req.user?.name ?? '';
    const item = await CapacityOverride.create(fields);
    await recordAudit({
        actor: req.user,
        action: fields.action === 'set' ? 'availability_override_set' : 'availability_override_removed',
        detail: fields.action === 'set' ? `${fields.advisorId}: ${fields.value}` : fields.advisorId,
    });
    res.status(201).json({ data: item });
}
