import { Router } from 'express';
import { requireAuth, requireRole, blockViewOnlyChanges } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/statusValues.js';
import { createRules, idRule, listRules, updateRules } from '../validators/students.validators.js';
import {
    createStudent,
    deleteStudent,
    getMyRecord,
    getStudent,
    listStudents,
    updateStudent,
} from '../controllers/students.controller.js';

const router = Router();

router.use(requireAuth, blockViewOnlyChanges);

const manage = requireRole(ROLES.COORDINATOR, ROLES.ADMIN);
// Students never see the list or other students' records.
const staff = requireRole(ROLES.ADVISOR, ROLES.COORDINATOR, ROLES.ADMIN, ROLES.DEAN, ROLES.CHAIRPERSON);

router.get('/', staff, listRules, validate, listStudents);
router.get('/me', requireRole(ROLES.STUDENT), getMyRecord); // must come before /:id
router.get('/:id', staff, idRule, validate, getStudent);
router.post('/', manage, createRules, validate, createStudent);
router.patch('/:id', manage, updateRules, validate, updateStudent);
router.delete('/:id', manage, idRule, validate, deleteStudent);

export default router;