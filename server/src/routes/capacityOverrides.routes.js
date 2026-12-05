import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRules, listRules } from '../validators/capacityOverrides.validators.js';
import { createOverride, listOverrides } from '../controllers/capacityOverrides.controller.js';

// Every signed-in user can read the history (students see the effect in the advisor directory).
// Only the coordinator adds lines. The dean and chairperson get 403.
const router = Router();

router.use(requireAuth);

router.get('/', listRules, validate, listOverrides);
router.post('/', requireRole(ROLES.COORDINATOR), createRules, validate, createOverride);

export default router;
