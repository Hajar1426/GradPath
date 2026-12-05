import { matchedData } from 'express-validator';
import { DegreePlan } from '../models/DegreePlan.js';
import { PlanVersion } from '../models/PlanVersion.js';
import { Course } from '../models/Course.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { PLAN_STATUS, ROLES } from '../constants/statusValues.js';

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


// Staff open any plan. A student can only open their own (403 for someone else's).
async function findPlanForViewer(req) {
    const plan = await DegreePlan.findById(req.params.id).populate('userId', 'name email');
    if (!plan) throw ApiError.notFound('Degree plan not found');
    if (req.user.role === ROLES.STUDENT && String(plan.userId._id) !== req.user.id) {
        throw ApiError.forbidden();
    }
    return plan;
}

// GET /api/degree-plans?status=submitted   (advisor review list)
export async function listPlans(req, res) {
    const { status } = matchedData(req, { locations: ['query'] });
    const filter = status ? { status } : {};
    const items = await DegreePlan.find(filter).populate('userId', 'name email').sort({ updatedAt: -1 });
    res.json({ data: items, total: items.length });
}

// GET /api/degree-plans/:id
export async function getPlan(req, res) {
    res.json({ data: await findPlanForViewer(req) });
}

// GET /api/degree-plans/:id/versions   (newest first)
export async function listVersions(req, res) {
    const plan = await findPlanForViewer(req);
    const items = await PlanVersion.find({ planId: plan.id }).sort({ version: -1 });
    res.json({ data: items, total: items.length });
}

// POST /api/degree-plans/:id/decision   { "decision": "approved" | "changes_requested", "comment": "..." }
export async function decidePlan(req, res) {
    const { decision, comment } = matchedData(req, { locations: ['body'] });
    const plan = await DegreePlan.findById(req.params.id);
    if (!plan) throw ApiError.notFound('Degree plan not found');
    if (plan.status !== PLAN_STATUS.SUBMITTED) {
        throw ApiError.conflict('Only a submitted plan can be approved or sent back');
    }

    const version = await PlanVersion.findOne({ planId: plan.id }).sort({ version: -1 });
    const now = new Date();
    version.decision = decision;
    version.decidedAt = now;
    version.decidedBy = req.user.id;
    if (comment) version.comments.push({ authorId: req.user.id, text: comment, at: now });
    await version.save();

    plan.status = decision === 'approved' ? PLAN_STATUS.APPROVED : PLAN_STATUS.CHANGES_REQUESTED;
    await plan.save();

    // Tell the student, like the front end did before.
    await Notification.create({
        user: plan.userId,
        title: decision === 'approved' ? 'Degree plan approved' : 'Degree plan changes requested',
        body: comment || (decision === 'approved'
            ? 'Your advisor approved your degree plan.'
            : 'Your advisor requested changes to your degree plan.'),
        link: '/student/plan',
    });

    res.json({ data: { plan, version } });
}