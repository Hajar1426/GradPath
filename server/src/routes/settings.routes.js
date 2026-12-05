import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { securityRules } from '../validators/settings.validators.js';
import { getSecurity, updateSecurity } from '../controllers/settings.controller.js';

const router = Router();

router.get('/security', requireAuth, getSecurity);
router.patch('/security', requireAuth, requireRole(ROLES.ADMIN), securityRules, validate, updateSecurity);

export default router;
