import { matchedData } from 'express-validator';
import { RosterEntry } from '../models/RosterEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/roster?search=&degree=&hasAccount=&flagged=&page=&limit=   -> { data: [...], total }
export async function listRoster(req, res) {
    const { search, degree, hasAccount, flagged, page = 1, limit = 100 } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (degree) filter.degree = degree;
    if (hasAccount !== undefined) filter.hasAccount = hasAccount;
    if (flagged) filter.notInLatestSheet = true;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        filter.$or = ['name', 'email', 'studentNumber', 'nationality'].map((field) => ({ [field]: pattern }));
    }
    const [rows, total] = await Promise.all([
        RosterEntry.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit),
        RosterEntry.countDocuments(filter),
    ]);
    res.json({ data: rows, total });
}

// POST /api/roster/import   body: { rows: [{ name, email, degree, studentNumber?, nationality?, studyLoad? }] }
// Same rules as the import page: add new students, update the ones already listed, never reset
// hasAccount, never delete anyone. Students missing from the sheet are only flagged.
export async function importRoster(req, res) {
    const { rows } = matchedData(req, { locations: ['body'] });

    const emails = rows.map((row) => row.email.toLowerCase());
    const repeated = emails.findIndex((email, index) => emails.indexOf(email) !== index);
    if (repeated !== -1) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: `rows[${repeated}].email`, message: 'Same email appears earlier in the file' },
        ]);
    }

    const alreadyListed = new Set((await RosterEntry.find({ email: { $in: emails } }).select('email')).map((r) => r.email));

    const operations = rows.map((row) => {
        const changes = { name: row.name, degree: row.degree, notInLatestSheet: false };
        // A blank cell in the sheet keeps what we already have.
        if (row.studentNumber) changes.studentNumber = row.studentNumber;
        if (row.nationality) changes.nationality = row.nationality;
        if (row.studyLoad !== undefined && row.studyLoad !== null) changes.studyLoadOverride = row.studyLoad;
        return {
            updateOne: {
                filter: { email: row.email.toLowerCase() },
                update: { $set: changes, $setOnInsert: { hasAccount: false } },
                upsert: true,
            },
        };
    });
    await RosterEntry.bulkWrite(operations);
    const flagged = await RosterEntry.updateMany({ email: { $nin: emails } }, { $set: { notInLatestSheet: true } });

    const result = {
        added: emails.filter((email) => !alreadyListed.has(email)).length,
        updated: emails.filter((email) => alreadyListed.has(email)).length,
        notInSheet: flagged.modifiedCount ?? 0,
    };
    await recordAudit({
        actor: req.user,
        action: 'roster_imported',
        detail: `${result.added} added, ${result.updated} updated, ${result.notInSheet} not in the sheet`,
    });
    res.json({ data: result });
}

// PATCH /api/roster/:id   body: any of { name, degree, studentNumber, nationality, studyLoadOverride }
export async function updateRosterEntry(req, res) {
    const { id, ...changes } = matchedData(req);
    const row = await RosterEntry.findById(id);
    if (!row) throw ApiError.notFound('Roster entry not found');
    row.set(changes); // the email never changes: it is how the roster is linked to the account
    await row.save();
    res.json({ data: row });
}

// DELETE /api/roster/:id   (only students who have not signed up yet)
export async function deleteRosterEntry(req, res) {
    const row = await RosterEntry.findById(matchedData(req).id);
    if (!row) throw ApiError.notFound('Roster entry not found');
    if (row.hasAccount) throw ApiError.conflict('This student already has an account. Disable the account instead.');
    await row.deleteOne();
    await recordAudit({ actor: req.user, action: 'roster_entry_removed', detail: row.email });
    res.status(204).end();
}
