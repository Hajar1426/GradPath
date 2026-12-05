import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';
import { PLAN_STATUS } from '../constants/statusValues.js';
import { COURSE_CODE_PATTERN, OFFERING_AREAS, TERM_PATTERN } from '../constants/offerings.js';
import { PROGRAMS, TERM_TYPES } from '../constants/planning.js';

// One term of the plan, for example { term: '261', type: 'planned', courses: ['ICS 557'] }
const termSchema = new mongoose.Schema(
    {
        term: { type: String, required: true, match: [TERM_PATTERN, 'Term should be 3 digits, like 261'] },
        type: { type: String, enum: TERM_TYPES, required: true },
        courses: { type: [{ type: String, match: COURSE_CODE_PATTERN }], default: [] },
    },
    { _id: false },
);

// A student's live degree plan. Same fields as src/data/degreePlans.js.
// Planning only: adding a course here never registers the student.
const degreePlanSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // one plan per student
        program: { type: String, enum: Object.values(PROGRAMS), required: true },
        majorArea: { type: String, enum: [...OFFERING_AREAS, null], default: null }, // MS Security has none
        status: { type: String, enum: Object.values(PLAN_STATUS), default: PLAN_STATUS.DRAFT },
        currentVersion: { type: Number, min: 0, default: 0 }, // goes up by 1 on every submit
        terms: { type: [termSchema], default: [] },
    },
    { timestamps: true },
);

// Advisors list plans by status (for example all submitted plans).
degreePlanSchema.index({ status: 1, updatedAt: -1 });
degreePlanSchema.plugin(toJSONPlugin);

export const DegreePlan = mongoose.model('DegreePlan', degreePlanSchema);