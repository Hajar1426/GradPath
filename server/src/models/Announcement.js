import mongoose from 'mongoose';
import { PUBLISH_STATUS, ROLES } from '../constants/statusValues.js';
import { ANNOUNCEMENT_CATEGORIES } from '../constants/announcements.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// Same fields as src/data/announcements.js on the front end.
// createdAt and updatedAt are added by { timestamps: true }.
const announcementSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 150 },
        category: { type: String, enum: ANNOUNCEMENT_CATEGORIES, default: 'general' },
        body: { type: String, required: true, trim: true, maxlength: 5000 },
        audience: {
            type: [{ type: String, enum: Object.values(ROLES) }],
            validate: { validator: (list) => list.length > 0, message: 'Choose at least one audience' },
        },
        status: { type: String, enum: Object.values(PUBLISH_STATUS), default: PUBLISH_STATUS.DRAFT },
        publishedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

// Lists are filtered by status and audience and sorted by newest first.
announcementSchema.index({ status: 1, audience: 1, createdAt: -1 });
announcementSchema.plugin(toJSONPlugin);

export const Announcement = mongoose.model('Announcement', announcementSchema);
