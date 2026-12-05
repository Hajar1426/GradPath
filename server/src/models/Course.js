import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';
import { COURSE_CODE_PATTERN, OFFERING_AREAS } from '../constants/offerings.js';

// The course catalog. Same fields as src/data/courses.js on the front end.
// Titles, credits and areas come from the KFUPM graduate student guides.
// Offerings and degree plans point to a course by its code (for example 'ICS 553').
const courseSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true, // one catalog entry per course (a duplicate gives a 409)
            trim: true,
            uppercase: true,
            match: [COURSE_CODE_PATTERN, 'Course code must look like ICS 553'],
        },
        title: { type: String, required: true, trim: true, maxlength: 150 },
        credits: { type: Number, required: true, min: 0, max: 12 },
        // null for courses outside Areas A-D (seminar, thesis, other departments)
        area: { type: String, enum: [...OFFERING_AREAS, null], default: null },
        // Codes GradPath can check automatically in a plan
        prerequisites: {
            type: [{ type: String, match: COURSE_CODE_PATTERN }],
            default: [],
        },
        // The official wording, including conditions GradPath cannot check
        prerequisiteText: { type: String, trim: true, default: '', maxlength: 300 },
        // For example 'security_elective', used by the program rules
        categories: { type: [String], default: [] },
    },
    { timestamps: true },
);

// The course list is filtered by area and sorted by code.
courseSchema.index({ area: 1, code: 1 });
courseSchema.plugin(toJSONPlugin);

export const Course = mongoose.model('Course', courseSchema);