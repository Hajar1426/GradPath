import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { changePasswordRules, preferencesRules } from '../validators/settings.validators.js';
import { codeRules, forgotRules, loginRules, resetRules, signUpRules } from '../validators/auth.validators.js';
import {
    activate, changePassword, resendActivationPublic, checkActivation, checkReset, forgotPassword, login, logout, me, resetPassword, signUp, updatePreferences,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', loginRules, validate, login);
router.get('/me', requireAuth, me);
router.post('/logout', requireAuth, logout);
router.patch('/me/preferences', requireAuth, preferencesRules, validate, updatePreferences);
router.post('/change-password', requireAuth, changePasswordRules, validate, changePassword);

router.post('/sign-up', signUpRules, validate, signUp);
router.post('/resend-activation', forgotRules, validate, resendActivationPublic);
router.get('/activate/:code', codeRules, validate, checkActivation);
router.post('/activate/:code', codeRules, validate, activate);

router.post('/forgot-password', forgotRules, validate, forgotPassword);
router.get('/reset-password/:code', codeRules, validate, checkReset);
router.post('/reset-password/:code', resetRules, validate, resetPassword);

export default router;
