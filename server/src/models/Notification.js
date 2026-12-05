import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';

// A message for one user, shown on the Notifications page.
const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        title: { type: String, required: true, trim: true, maxlength: 150 },
        body: { type: String, default: '', trim: true, maxlength: 500 },
        link: { type: String, default: '', trim: true }, // a front-end page, such as /settings
        read: { type: Boolean, default: false },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.plugin(toJSONPlugin);

export const Notification = mongoose.model('Notification', notificationSchema);
