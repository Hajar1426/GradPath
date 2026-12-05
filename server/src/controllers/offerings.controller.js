import { matchedData } from 'express-validator';
import { Offering } from '../models/Offering.js';
import { Course } from '../models/Course.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/audit.js';
import { PUBLISH_STATUS } from '../constants/statusValues.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const label = (o) => `${o.courseCode} section ${o.section} term ${o.term}`;

// Title and area always come from the course catalog, so an offering can never show
// a wrong course name. A course code that is not in the catalog is rejected with 400.
async function copyFromCatalog(target) {
    const course = await Course.findOne({ code: target.courseCode });
    if (!course) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: 'courseCode', message: `${target.courseCode} is not in the course catalog` },
        ]);
    }
    target.title = course.title;
    target.area = course.area;
}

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

    await copyFromCatalog(fields);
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
        await copyFromCatalog(item); // also fixes an offering that was saved before this check existed
    await item.save(); // runs the schema validation and the unique index again

    let action = 'offering_updated';
    if (item.status === PUBLISH_STATUS.PUBLISHED && !wasPublished) action = 'offering_published';
    else if (fields.status === PUBLISH_STATUS.ARCHIVED) action = 'offering_archived';
    await recordAudit({ actor: req.user, action, detail: label(item) });
    res.json({ data: item });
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
