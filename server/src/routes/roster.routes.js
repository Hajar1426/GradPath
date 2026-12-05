import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { importRosterRules, listRosterRules, rosterIdRules, updateRosterRules } from '../validators/roster.validators.js';
import { deleteRosterEntry, importRoster, listRoster, updateRosterEntry } from '../controllers/roster.controller.js';

const router = Router();

router.use(requireAuth);

// Reading: the admin, coordinator, dean and chairperson (the dean and chairperson are view-only).
router.get('/', requireRole(ROLES.ADMIN, ROLES.COORDINATOR, ROLES.DEAN, ROLES.CHAIRPERSON), listRosterRules, validate, listRoster);

// Changing: the coordinator only.
router.post('/import', requireRole(ROLES.COORDINATOR), importRosterRules, validate, importRoster);
router.patch('/:id', requireRole(ROLES.COORDINATOR), updateRosterRules, validate, updateRosterEntry);
router.delete('/:id', requireRole(ROLES.COORDINATOR), rosterIdRules, validate, deleteRosterEntry);

export default router;
