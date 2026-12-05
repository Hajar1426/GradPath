import mongoose from 'mongoose';
import { PUBLISH_STATUS } from '../constants/statusValues.js';
import {
    COURSE_CODE_PATTERN,
    MAX_SEATS,
    OFFERING_AREAS,
    SECTION_PATTERN,
    TERM_PATTERN,
    isValidTimeRange,
    normalizeDays,
} from '../constants/offerings.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// Same fields as src/data/offerings.js on the front end.
// title and area are copied from the course catalog (Course model, Member 3) on every
// create and update, so they always match the course with the same courseCode.
const offeringSchema = new mongoose.Schema(
    {
        courseCode: { type: String, required: true, trim: true, match: [COURSE_CODE_PATTERN, 'Course code should look like ICS 553'] },
        title: { type: String, required: true, trim: true, maxlength: 150 },
                area: { type: String, enum: [...OFFERING_AREAS, null], default: null }, // null: course has no area
        term: { type: String, required: true, trim: true, match: [TERM_PATTERN, 'Term should be 3 digits, like 261'] },
        section: { type: String, trim: true, default: '01', match: [SECTION_PATTERN, 'Section should look like 01'] },
        instructor: { type: String, trim: true, maxlength: 100, default: '' },
        days: {
            type: String,
            default: '',
            validate: { validator: (v) => normalizeDays(v) === v, message: 'Days should be like "Sun Tue"' },
        },
        time: {
            type: String,
            default: '',
            validate: { validator: isValidTimeRange, message: 'Time should look like 08:00-09:15, start before end' },
        },
        seats: { type: Number, min: 0, max: MAX_SEATS, default: 0, validate: { validator: Number.isInteger, message: 'Seats must be a whole number' } },
        status: { type: String, enum: Object.values(PUBLISH_STATUS), default: PUBLISH_STATUS.DRAFT },
        publishedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

// One section of a course per term. A second one is rejected with 409 (see errorHandler).
offeringSchema.index({ courseCode: 1, term: 1, section: 1 }, { unique: true });
// Students list the published offerings of one term.
offeringSchema.index({ term: 1, status: 1 });
offeringSchema.plugin(toJSONPlugin);

export const Offering = mongoose.model('Offering', offeringSchema);
