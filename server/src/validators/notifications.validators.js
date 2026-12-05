import { param, query } from 'express-validator';

export const listNotificationRules = [query('unread').optional().isBoolean().toBoolean()];
export const notificationIdRules = [param('id').isMongoId().withMessage('This notification id is not valid.')];
