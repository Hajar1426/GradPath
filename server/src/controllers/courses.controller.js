import { matchedData } from 'express-validator';
import { Course } from '../models/Course.js';
import { ApiError } from '../utils/ApiError.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/courses?area=A&search=security
export async function listCourses(req, res) {
    const { area, search } = matchedData(req, { locations: ['query'] });
    const filter = {};
    if (area) filter.area = area;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ code: pattern }, { title: pattern }];
    }

    const items = await Course.find(filter).sort({ code: 1 });
    res.json({ data: items, total: items.length });
}

// GET /api/courses/:code
export async function getCourse(req, res) {
    const { code } = matchedData(req, { locations: ['params'] });
    const item = await Course.findOne({ code });
    if (!item) throw ApiError.notFound(`Course ${code} is not in the catalog`);
    res.json({ data: item });
}