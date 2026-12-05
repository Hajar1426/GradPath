import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { loginRules } from '../validators/auth.validators.js';
import { login, me } from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', loginRules, validate, login);
router.get('/me', requireAuth, me);

export default router;
