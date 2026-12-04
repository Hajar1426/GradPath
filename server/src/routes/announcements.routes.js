import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validators/announcements.validators.js';
import {
    createAnnouncement,
    deleteAnnouncement,
    getAnnouncement,
    listAnnouncements,
    updateAnnouncement,
} from '../controllers/announcements.controller.js';

// Express 5 passes errors thrown in async handlers to errorHandler automatically.
const router = Router();

router.get('/', listRules, validate, listAnnouncements);
router.get('/:id', idRule, validate, getAnnouncement);
router.post('/', createRules, validate, createAnnouncement);
router.patch('/:id', updateRules, validate, updateAnnouncement);
router.delete('/:id', idRule, validate, deleteAnnouncement);

export default router;
