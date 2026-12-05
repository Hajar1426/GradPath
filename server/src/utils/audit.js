import { AuditEvent } from '../models/AuditEvent.js';
import { Notification } from '../models/Notification.js';

// Other members can call these from their controllers too:
//   await recordAudit({ user: someUser, actor: req.user, action: 'announcement_published' });
//   await notify({ user: someUser, title: 'Plan approved', body: '...', link: '/student/plan' });
// They never throw: if saving a log line fails, the real action the person asked for must still work.

const idOf = (value) => (value && value._id ? value._id : value ?? null); // accepts a user or just an id

export async function recordAudit({ user = null, actor = null, action, detail = '' }) {
    try {
        await AuditEvent.create({ user: idOf(user), actor: idOf(actor), action, detail });
    } catch (error) {
        console.error('Could not save audit event:', error.message);
    }
}

export async function notify({ user, title, body = '', link = '' }) {
    try {
        await Notification.create({ user: idOf(user), title, body, link });
    } catch (error) {
        console.error('Could not save notification:', error.message);
    }
}
