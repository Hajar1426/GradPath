import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { codeRule, listRules } from '../validators/courses.validators.js';
import { getCourse, listCourses } from '../controllers/courses.controller.js';

const router = Router();

// Every signed-in user can read the catalog. It is read-only:
// titles, credits and areas come from the KFUPM student guides.
router.use(requireAuth);

router.get('/', listRules, validate, listCourses);
router.get('/:code', codeRule, validate, getCourse);

export default router;