import { Router } from 'express';
import { requireAuth, requireRole, blockViewOnlyChanges } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/statusValues.js';
import { createRules, idRule, listRules, updateRules } from '../validators/advisors.validators.js';
import {
    createAdvisor,
    deleteAdvisor,
    getAdvisor,
    getMyProfile,
    listAdvisors,
    updateAdvisor,
} from '../controllers/advisors.controller.js';

// Express 5 passes errors thrown in async handlers to errorHandler automatically.
const router = Router();

// Every advisor route needs a signed-in user. Dean and chairperson can read but not change.
router.use(requireAuth, blockViewOnlyChanges);

const manage = requireRole(ROLES.COORDINATOR, ROLES.ADMIN);
const manageOrSelf = requireRole(ROLES.COORDINATOR, ROLES.ADMIN, ROLES.ADVISOR);

router.get('/', listRules, validate, listAdvisors);
router.get('/me', requireRole(ROLES.ADVISOR), getMyProfile); // must come before /:id
router.get('/:id', idRule, validate, getAdvisor);
router.post('/', manage, createRules, validate, createAdvisor);
router.patch('/:id', manageOrSelf, updateRules, validate, updateAdvisor);
router.delete('/:id', manage, idRule, validate, deleteAdvisor);

export default router;