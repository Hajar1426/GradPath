import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';
import { PLAN_DECISIONS } from '../constants/planning.js';

// A frozen copy of a plan, saved each time the student submits it.
// Same fields as src/data/planVersions.js. Saving a draft does not create a version.
const commentSchema = new mongoose.Schema(
    {
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 1000 },
        at: { type: Date, default: Date.now },
    },
    { _id: true },
);

const planVersionSchema = new mongoose.Schema(
    {
        planId: { type: mongoose.Schema.Types.ObjectId, ref: 'DegreePlan', required: true },
        version: { type: Number, required: true, min: 1 },
        terms: { type: Array, required: true }, // copied from the plan as it was at submit time
        submittedAt: { type: Date, default: Date.now },
        decision: { type: String, enum: [...PLAN_DECISIONS, null], default: null }, // null = waiting for the advisor
        decidedAt: { type: Date, default: null },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        comments: { type: [commentSchema], default: [] },
    },
    { timestamps: true },
);

// Each version number appears once per plan, and history is read newest first.
planVersionSchema.index({ planId: 1, version: -1 }, { unique: true });
planVersionSchema.plugin(toJSONPlugin);

export const PlanVersion = mongoose.model('PlanVersion', planVersionSchema);