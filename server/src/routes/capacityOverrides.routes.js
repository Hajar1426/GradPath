import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRules, listRules } from '../validators/capacityOverrides.validators.js';
import { createOverride, listOverrides } from '../controllers/capacityOverrides.controller.js';

const router = Router();

router.get('/', listRules, validate, listOverrides);
router.post('/', createRules, validate, createOverride);

export default router;