import mongoose from 'mongoose';
import { PUBLISH_STATUS } from '../constants/statusValues.js';
import { COURSE_PATTERN, RESOURCE_TYPES, RESOURCE_URL_PATTERN } from '../constants/resources.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// Same fields as src/data/resources.js on the front end.
const resourceSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 150 },
        type: { type: String, enum: RESOURCE_TYPES, required: true },
        course: { type: String, required: true, trim: true, match: [COURSE_PATTERN, 'Course must be "Common" or a code like "ICS 553"'] },
        url: { type: String, required: true, trim: true, match: [RESOURCE_URL_PATTERN, 'Enter a full link starting with https://'] },
        fileName: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, maxlength: 1000, default: '' },
        status: { type: String, enum: Object.values(PUBLISH_STATUS), default: PUBLISH_STATUS.DRAFT },
    },
    { timestamps: true },
);

resourceSchema.index({ status: 1, course: 1, updatedAt: -1 });
resourceSchema.plugin(toJSONPlugin);

export const Resource = mongoose.model('Resource', resourceSchema);