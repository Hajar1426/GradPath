import { Router } from 'express';
import { blockViewOnlyChanges, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/statusValues.js';
import { createRules, decisionRules, idRule, listRules, saveDraftRules } from '../validators/degreePlans.validators.js';
import {
    createMyPlan,
    decidePlan,
    getMyPlan,
    getPlan,
    listPlans,
    listVersions,
    saveMyDraft,
    submitMyPlan,
} from '../controllers/degreePlans.controller.js';

const router = Router();

// Everyone must be signed in. The dean and chairperson can read but not change.
router.use(requireAuth, blockViewOnlyChanges);

// The student's own plan. "/mine" comes before "/:id" routes so it is not read as an id.
router.get('/mine', requireRole(ROLES.STUDENT), getMyPlan);
router.post('/', requireRole(ROLES.STUDENT), createRules, validate, createMyPlan);
router.patch('/mine', requireRole(ROLES.STUDENT), saveDraftRules, validate, saveMyDraft);
router.post('/mine/submit', requireRole(ROLES.STUDENT), submitMyPlan);

// Advisor review. Staff can read; only the advisor decides.
const STAFF = [ROLES.ADVISOR, ROLES.COORDINATOR, ROLES.DEAN, ROLES.CHAIRPERSON];
router.get('/', requireRole(...STAFF), listRules, validate, listPlans);
router.get('/:id', requireRole(...STAFF, ROLES.STUDENT), idRule, validate, getPlan);
router.get('/:id/versions', requireRole(...STAFF, ROLES.STUDENT), idRule, validate, listVersions);
router.post('/:id/decision', requireRole(ROLES.ADVISOR), decisionRules, validate, decidePlan);

export default router;