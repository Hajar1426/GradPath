import { matchedData } from 'express-validator';
import { Offering } from '../models/Offering.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';
import { PUBLISH_STATUS } from '../constants/statusValues.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const label = (o) => `${o.courseCode} section ${o.section} term ${o.term}`;

// GET /api/offerings?term=261&status=published&area=A&courseCode=ICS 553&search=learning
export async function listOfferings(req, res) {
    const { term, status, area, courseCode, search } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (term) filter.term = term;
    if (status) filter.status = status;
    if (area) filter.area = area;
    if (courseCode) filter.courseCode = courseCode;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ courseCode: pattern }, { title: pattern }, { instructor: pattern }];
    }

    // Newest term first, then by course and section, like the offerings table.
    const items = await Offering.find(filter).sort({ term: -1, courseCode: 1, section: 1 });
    res.json({ data: items, total: items.length });
}

// GET /api/offerings/:id
export async function getOffering(req, res) {
    const item = await Offering.findById(req.params.id);
    if (!item) throw ApiError.notFound('Offering not found');
    res.json({ data: item });
}

// POST /api/offerings   (new offerings are drafts unless status is sent)
export async function createOffering(req, res) {
    const fields = matchedData(req, { locations: ['body'] }); // only the fields we validated
    if (fields.status === PUBLISH_STATUS.PUBLISHED) fields.publishedAt = new Date();

    const item = await Offering.create(fields); // a repeated course + term + section ends as 409
    await recordAudit({
        actor: req.user,
        action: item.status === PUBLISH_STATUS.PUBLISHED ? 'offering_published' : 'offering_created',
        detail: label(item),
    });
    res.status(201).json({ data: item });
}

// PATCH /api/offerings/:id   (also used to publish, archive and restore: { "status": "archived" })
export async function updateOffering(req, res) {
    const fields = matchedData(req, { locations: ['body'] });
    const item = await Offering.findById(req.params.id);
    if (!item) throw ApiError.notFound('Offering not found');

    const wasPublished = item.status === PUBLISH_STATUS.PUBLISHED;
    // publishedAt is set the first time it is published, never by the client.
    if (fields.status === PUBLISH_STATUS.PUBLISHED && !item.publishedAt) fields.publishedAt = new Date();

    item.set(fields);
    await item.save(); // runs the schema validation and the unique index again

    let action = 'offering_updated';
    if (item.status === PUBLISH_STATUS.PUBLISHED && !wasPublished) action = 'offering_published';
    else if (fields.status === PUBLISH_STATUS.ARCHIVED) action = 'offering_archived';
    await recordAudit({ actor: req.user, action, detail: label(item) });
    res.json({ data: item });
}

// POST /api/offerings/import   body: { rows: [...] }   -> { added, updated }
// Same rules as the import page: a row is matched by course + term + section.
// A new row is saved as a draft. An existing offering gets the new values and keeps its status.
export async function importOfferings(req, res) {
    // The validators already tidied each row (code, section, days, seats), so we read req.body.
    const rows = req.body.rows.map((row) => ({
        courseCode: row.courseCode,
        title: row.title,
        term: row.term,
        section: row.section ?? '01',
        area: row.area ?? 'A',
        instructor: row.instructor ?? '',
        days: row.days ?? '',
        time: row.time ?? '',
        seats: row.seats ?? 0,
    }));

    const keyOf = (o) => `${o.courseCode}|${o.term}|${o.section}`;
    const keys = rows.map(keyOf);
    const repeated = keys.findIndex((key, index) => keys.indexOf(key) !== index);
    if (repeated !== -1) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: `rows[${repeated}]`, message: 'Same course, term and section appear earlier in the file' },
        ]);
    }

    // Which rows already exist (one query for all of them)
    const existing = await Offering.find({ $or: rows.map(({ courseCode, term, section }) => ({ courseCode, term, section })) }).select('courseCode term section');
    const existingKeys = new Set(existing.map(keyOf));

    await Offering.bulkWrite(
        rows.map(({ courseCode, term, section, ...values }) => ({
            updateOne: {
                filter: { courseCode, term, section },
                update: { $set: values, $setOnInsert: { status: PUBLISH_STATUS.DRAFT, publishedAt: null } },
                upsert: true,
            },
        })),
    );

    const result = {
        added: keys.filter((key) => !existingKeys.has(key)).length,
        updated: keys.filter((key) => existingKeys.has(key)).length,
    };
    await recordAudit({ actor: req.user, action: 'offerings_imported', detail: `${result.added} added, ${result.updated} updated` });
    res.json({ data: result });
}

// DELETE /api/offerings/:id
// Only an archived offering can be deleted, so a published one never disappears from students' plans.
export async function deleteOffering(req, res) {
    const item = await Offering.findById(req.params.id);
    if (!item) throw ApiError.notFound('Offering not found');
    if (item.status !== PUBLISH_STATUS.ARCHIVED) {
        throw ApiError.conflict('Archive the offering before deleting it');
    }
    await item.deleteOne();
    await recordAudit({ actor: req.user, action: 'offering_deleted', detail: label(item) });
    res.status(204).end();
}
