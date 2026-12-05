import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserRules, listUsersRules, updateUserRules, userIdRules } from '../validators/users.validators.js';
import { createUser, listUsers, resendActivation, sendResetLink, updateUser } from '../controllers/users.controller.js';

const router = Router();

// Everything here is for the administrator only.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/', listUsersRules, validate, listUsers);
router.post('/', createUserRules, validate, createUser);
router.patch('/:id', updateUserRules, validate, updateUser);
router.post('/:id/resend-activation', userIdRules, validate, resendActivation);
router.post('/:id/send-reset-link', userIdRules, validate, sendResetLink);

export default router;
