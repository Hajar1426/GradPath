import { api } from './client';

// Degree plan routes (server/src/routes/degreePlans.routes.js).
// Only term, type and courses are sent: the server sets ids, status, versions and dates.
const cleanTerms = (terms) =>
    terms.map(({ term, type, courses }) => ({ term, type, courses: [...(courses ?? [])] }));

// ---- Student ----

// The signed-in student's plan. Throws an error with status 404 if they have none yet.
export async function fetchMyPlan() {
    const { data } = await api.get('/degree-plans/mine');
    return data;
}

// Save draft. Returns the saved plan.
export async function saveMyDraft(terms) {
    const { data } = await api.patch('/degree-plans/mine', { terms: cleanTerms(terms) });
    return data;
}

// Submit for advisor review. Returns { plan, version }.
export async function submitMyPlan() {
    const { data } = await api.post('/degree-plans/mine/submit');
    return data;
}

// ---- Advisor review ----

// All plans, or only one status: fetchPlans('submitted').
export async function fetchPlans(status) {
    const { data } = await api.get(status ? `/degree-plans?status=${status}` : '/degree-plans');
    return data;
}

// Version history of one plan, newest first.
export async function fetchPlanVersions(planId) {
    const { data } = await api.get(`/degree-plans/${planId}/versions`);
    return data;
}

// decision: 'approved' or 'changes_requested'. Returns { plan, version }.
export async function decidePlan(planId, decision, comment) {
    const { data } = await api.post(`/degree-plans/${planId}/decision`, { decision, comment: comment || undefined });
    return data;
}
