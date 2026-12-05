import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listNotificationRules, notificationIdRules } from '../validators/notifications.validators.js';
import { listMine, markAllRead, markRead } from '../controllers/notifications.controller.js';

const router = Router();

// Any signed-in user, including the view-only dean and chairperson, can manage their own notifications.
router.use(requireAuth);

router.get('/', listNotificationRules, validate, listMine);
router.post('/read-all', markAllRead);
router.patch('/:id/read', notificationIdRules, validate, markRead);

export default router;
