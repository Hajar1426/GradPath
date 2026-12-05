import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, importRules, listRules, updateRules } from '../validators/offerings.validators.js';
import {
    createOffering,
    deleteOffering,
    getOffering,
    importOfferings,
    listOfferings,
    updateOffering,
} from '../controllers/offerings.controller.js';

// Every signed-in user can read offerings (students see the published ones on their pages).
// Only the coordinator can change them. The dean and chairperson get 403 on changes.
// Express 5 passes errors thrown in async handlers to errorHandler automatically.
const router = Router();
const coordinatorOnly = requireRole(ROLES.COORDINATOR);

router.use(requireAuth);

router.get('/', listRules, validate, listOfferings);
router.get('/:id', idRule, validate, getOffering);
router.post('/', coordinatorOnly, createRules, validate, createOffering);
router.post('/import', coordinatorOnly, importRules, validate, importOfferings);
router.patch('/:id', coordinatorOnly, updateRules, validate, updateOffering);
router.delete('/:id', coordinatorOnly, idRule, validate, deleteOffering);

export default router;
