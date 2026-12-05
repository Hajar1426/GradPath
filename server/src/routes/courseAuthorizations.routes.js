import { Router } from 'express';
import { blockViewOnlyChanges, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/statusValues.js';
import { createRules, listRules } from '../validators/courseAuthorizations.validators.js';
import { createRequest, listMine, listRequests } from '../controllers/courseAuthorizations.controller.js';

const router = Router();
router.use(requireAuth, blockViewOnlyChanges);

// Member 3: the student creates and reads their own requests.
router.post('/', requireRole(ROLES.STUDENT), createRules, validate, createRequest);
router.get('/mine', requireRole(ROLES.STUDENT), listMine);

// The coordinator's list (Member 4's Requests page). Dean and chairperson can read it.
router.get('/', requireRole(ROLES.COORDINATOR, ROLES.DEAN, ROLES.CHAIRPERSON), listRules, validate, listRequests);

// Member 4 adds: router.patch('/:id/decision', requireRole(ROLES.COORDINATOR), ...)

export default router;