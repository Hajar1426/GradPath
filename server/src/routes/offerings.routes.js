import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validators/offerings.validators.js';
import {
    createOffering,
    deleteOffering,
    getOffering,
    listOfferings,
    updateOffering,
} from '../controllers/offerings.controller.js';

// Express 5 passes errors thrown in async handlers to errorHandler automatically.
// Role checks (coordinator changes, everyone signed in reads) are added to all Member 4 routes
// together, when the front end sends the token: router.use(requireAuth, blockViewOnlyChanges).
const router = Router();

router.get('/', listRules, validate, listOfferings);
router.get('/:id', idRule, validate, getOffering);
router.post('/', createRules, validate, createOffering);
router.patch('/:id', updateRules, validate, updateOffering);
router.delete('/:id', idRule, validate, deleteOffering);

export default router;
