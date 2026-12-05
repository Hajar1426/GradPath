import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules } from '../validators/imports.validators.js';
import { createImport, getImport, listImports } from '../controllers/imports.controller.js';

// The import history belongs to the coordinator's Import page.
// The coordinator, dean and chairperson can read it; only the coordinator adds lines.
const router = Router();
const readers = requireRole(ROLES.COORDINATOR, ROLES.DEAN, ROLES.CHAIRPERSON);

router.use(requireAuth);

router.get('/', readers, listRules, validate, listImports);
router.get('/:id', readers, idRule, validate, getImport);
router.post('/', requireRole(ROLES.COORDINATOR), createRules, validate, createImport);

export default router;
