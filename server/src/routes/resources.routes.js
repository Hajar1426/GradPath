import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validators/resources.validators.js';
import {
    createResource,
    deleteResource,
    getResource,
    listResources,
    updateResource,
} from '../controllers/resources.controller.js';

const router = Router();

router.get('/', listRules, validate, listResources);
router.get('/:id', idRule, validate, getResource);
router.post('/', createRules, validate, createResource);
router.patch('/:id', updateRules, validate, updateResource);
router.delete('/:id', idRule, validate, deleteResource);

export default router;