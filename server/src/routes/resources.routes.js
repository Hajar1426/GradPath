import { Router } from 'express';
import { ROLES } from '../constants/statusValues.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validators/resources.validators.js';
import { uploadOneFile } from '../middleware/upload.js';
import {
    createResource,
    deleteResource,
    getResource,
    listResources,
    updateResource,
    uploadResourceFile,
} from '../controllers/resources.controller.js';
// Every signed-in user can read resources (students see the published ones).
// Only the coordinator adds, changes, uploads or deletes. The dean and chairperson get 403.
const router = Router();
const coordinatorOnly = requireRole(ROLES.COORDINATOR);

router.use(requireAuth);

// /upload comes before /:id so "upload" is not read as an id.
// The role is checked before the file is read, so a refused upload never saves a file.
router.post('/upload', coordinatorOnly, uploadOneFile, uploadResourceFile);
router.get('/', listRules, validate, listResources);
router.get('/:id', idRule, validate, getResource);
router.post('/', coordinatorOnly, createRules, validate, createResource);
router.patch('/:id', coordinatorOnly, updateRules, validate, updateResource);
router.delete('/:id', coordinatorOnly, idRule, validate, deleteResource);

export default router;