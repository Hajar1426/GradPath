import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules } from '../validators/imports.validators.js';
import { createImport, getImport, listImports } from '../controllers/imports.controller.js';

const router = Router();

router.get('/', listRules, validate, listImports);
router.get('/:id', idRule, validate, getImport);
router.post('/', createRules, validate, createImport);

export default router;