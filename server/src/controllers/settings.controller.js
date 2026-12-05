import { matchedData } from 'express-validator';
import { Setting } from '../models/Setting.js';
import { recordAudit } from '../utils/audit.js';

const SECURITY_DEFAULTS = { sessionTimeoutMinutes: 30 }; // used until the admin saves something

async function readSecurity() {
    const stored = await Setting.findOne({ key: 'security' });
    return { ...SECURITY_DEFAULTS, ...(stored ? stored.toJSON() : {}) };
}

// GET /api/settings/security   (any signed-in user: the browser needs the timeout to sign people out)
export async function getSecurity(_req, res) {
    res.json({ data: await readSecurity() });
}

// PATCH /api/settings/security   body: { sessionTimeoutMinutes }   (admin only)
export async function updateSecurity(req, res) {
    const { sessionTimeoutMinutes } = matchedData(req, { locations: ['body'] });
    const before = await readSecurity();
    if (before.sessionTimeoutMinutes !== sessionTimeoutMinutes) {
        await Setting.findOneAndUpdate(
            { key: 'security' },
            { key: 'security', sessionTimeoutMinutes },
            { upsert: true, returnDocument: 'after', runValidators: true },
        );
        await recordAudit({
            actor: req.user,
            action: 'security_settings_changed',
            detail: `Session timeout: ${before.sessionTimeoutMinutes} → ${sessionTimeoutMinutes} minutes`,
        });
    }
    res.json({ data: await readSecurity() });
}
