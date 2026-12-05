import { matchedData } from 'express-validator';
import { DegreePlan } from '../models/DegreePlan.js';
import { PlanVersion } from '../models/PlanVersion.js';
import { Course } from '../models/Course.js';
import { ApiError } from '../utils/ApiError.js';
import { PLAN_STATUS } from '../constants/statusValues.js';

async function findMyPlan(req) {
    const plan = await DegreePlan.findOne({ userId: req.user.id });
    if (!plan) throw ApiError.notFound('You have not started a degree plan yet');
    return plan;
}

// Every course in the plan must exist in the course catalog.
async function checkCoursesExist(terms) {
    const codes = [...new Set(terms.flatMap((t) => t.courses))];
    const found = await Course.find({ code: { $in: codes } }).distinct('code');
    const unknown = codes.filter((code) => !found.includes(code));
    if (unknown.length) {
        throw ApiError.badRequest('Some fields are not valid', [
            { field: 'terms', message: `Not in the course catalog: ${unknown.join(', ')}` },
        ]);
    }
}

// GET /api/degree-plans/mine
export async function getMyPlan(req, res) {
    res.json({ data: await findMyPlan(req) });
}

// POST /api/degree-plans   (a student starts their plan once)
export async function createMyPlan(req, res) {
    const { program, majorArea } = matchedData(req, { locations: ['body'] });
    if (await DegreePlan.exists({ userId: req.user.id })) {
        throw ApiError.conflict('You already have a degree plan');
    }
    const plan = await DegreePlan.create({ userId: req.user.id, program, majorArea: majorArea ?? null });
    res.status(201).json({ data: plan });
}

// PATCH /api/degree-plans/mine   (Save draft)
export async function saveMyDraft(req, res) {
    const { terms } = matchedData(req, { locations: ['body'] });
    const plan = await findMyPlan(req);
    await checkCoursesExist(terms);

    plan.terms = terms;
    plan.status = PLAN_STATUS.DRAFT; // an edited plan has to be submitted again
    await plan.save();
    res.json({ data: plan });
}

// POST /api/degree-plans/mine/submit   (Submit for advisor review)
export async function submitMyPlan(req, res) {
    const plan = await findMyPlan(req);
    if (plan.status === PLAN_STATUS.SUBMITTED) {
        throw ApiError.conflict('This plan is already waiting for your advisor');
    }
    if (!plan.terms.some((t) => t.courses.length > 0)) {
        throw ApiError.badRequest('Add at least one course before submitting');
    }

    const nextVersion = plan.currentVersion + 1;
    // A frozen copy of the plan as it is now. Later drafts do not change it.
    const version = await PlanVersion.create({
        planId: plan.id,
        version: nextVersion,
        terms: plan.terms.map((t) => ({ term: t.term, type: t.type, courses: [...t.courses] })),
    });

    plan.status = PLAN_STATUS.SUBMITTED;
    plan.currentVersion = nextVersion;
    await plan.save();
    res.status(201).json({ data: { plan, version } });
}