import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listAuditRules } from '../validators/auditEvents.validators.js';
import { listAuditEvents } from '../controllers/auditEvents.controller.js';

const router = Router();

router.get('/', requireAuth, requireRole(ROLES.ADMIN), listAuditRules, validate, listAuditEvents);

export default router;
