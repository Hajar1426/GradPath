import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';

// One line in the admin's audit log: who did what to whom, and when.
// "user" is the account the action is about. "actor" is the person who did it
// (the admin who disabled an account, for example). Both are empty for system-wide changes.
const auditEventSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        action: { type: String, required: true, trim: true }, // same words as the front end: sign_in, role_changed, ...
        detail: { type: String, default: '', trim: true, maxlength: 300 },
    },
    { timestamps: { createdAt: true, updatedAt: false } }, // an audit event is never edited
);

auditEventSchema.index({ createdAt: -1 });
auditEventSchema.plugin(toJSONPlugin);

export const AuditEvent = mongoose.model('AuditEvent', auditEventSchema);
