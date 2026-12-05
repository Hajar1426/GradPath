import { Router } from 'express';
import mongoose from 'mongoose';
import announcementsRoutes from './announcements.routes.js';
import resourcesRoutes from './resources.routes.js';
import importsRoutes from './imports.routes.js';
import capacityOverridesRoutes from './capacityOverrides.routes.js';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import auditEventsRoutes from './auditEvents.routes.js';
import notificationsRoutes from './notifications.routes.js';
import settingsRoutes from './settings.routes.js';
import rosterRoutes from './roster.routes.js';
import offeringsRoutes from './offerings.routes.js';
import coursesRoutes from './courses.routes.js';
import degreePlansRoutes from './degreePlans.routes.js';
import courseAuthorizationsRoutes from './courseAuthorizations.routes.js';
import advisorsRoutes from './advisors.routes.js';
import studentsRoutes from './students.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
    const db = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ data: { status: 'ok', db } });
});

// Each member adds their resource here, one line each:
router.use('/announcements', announcementsRoutes);
router.use('/resources', resourcesRoutes);
router.use('/imports', importsRoutes);
router.use('/capacity-overrides', capacityOverridesRoutes);
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/audit-events', auditEventsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/settings', settingsRoutes);
router.use('/roster', rosterRoutes);
router.use('/offerings', offeringsRoutes);
router.use('/courses', coursesRoutes);
router.use('/degree-plans', degreePlansRoutes);
router.use('/course-authorizations', courseAuthorizationsRoutes);
router.use('/advisors', advisorsRoutes);
router.use('/students', studentsRoutes);
// router.use('/annual-reports', annualReportsRoutes);


export default router;