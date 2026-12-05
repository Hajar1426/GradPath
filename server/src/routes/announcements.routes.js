import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validators/announcements.validators.js';
import {
    createAnnouncement,
    deleteAnnouncement,
    getAnnouncement,
    listAnnouncements,
    updateAnnouncement,
} from '../controllers/announcements.controller.js';

// Every signed-in user can read announcements. Only the coordinator writes them
// (the dean and chairperson get 403). The signed-in user is the author of the notifications.
// Express 5 passes errors thrown in async handlers to errorHandler automatically.
const router = Router();
const coordinatorOnly = requireRole(ROLES.COORDINATOR);

router.use(requireAuth);

router.get('/', listRules, validate, listAnnouncements);
router.get('/:id', idRule, validate, getAnnouncement);
router.post('/', coordinatorOnly, createRules, validate, createAnnouncement);
router.patch('/:id', coordinatorOnly, updateRules, validate, updateAnnouncement);
router.delete('/:id', coordinatorOnly, idRule, validate, deleteAnnouncement);

export default router;
