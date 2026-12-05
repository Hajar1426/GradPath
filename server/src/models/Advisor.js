import mongoose from 'mongoose';
import { AVAILABILITY } from '../constants/statusValues.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// The coordinator's manual availability setting (only the coordinator writes it).
// Matches coordinatorOverride in src/data/advisors.js: { value, reason, by, at }.
const overrideSchema = new mongoose.Schema(
    {
        value: { type: String, enum: Object.values(AVAILABILITY), required: true },
        reason: { type: String, required: true, trim: true, maxlength: 500 },
        by: { type: String, trim: true, default: '' },
        at: { type: Date, default: Date.now },
    },
    { _id: false },
);

// One advisor profile. Same fields as src/data/advisors.js on the front end.
// Availability is not stored here: the front end works it out from capacity
// and the number of students assigned to this advisor.
const advisorSchema = new mongoose.Schema(
    {
        // The advisor's sign-in account. null until the advisor has an account.
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@kfupm\.edu\.sa$/, 'Use a university email ending in @kfupm.edu.sa'],
        },
        title: { type: String, trim: true, maxlength: 100, default: '' },
        degree: { type: String, trim: true, maxlength: 150, default: '' },
        department: { type: String, required: true, trim: true, maxlength: 20 },
        office: { type: String, trim: true, maxlength: 50, default: '' },
        officeHours: { type: String, trim: true, maxlength: 100, default: '' },
        bio: { type: String, trim: true, maxlength: 2000, default: '' },
        researchAreas: { type: [{ type: String, trim: true, maxlength: 100 }], default: [] },
        courses: { type: [{ type: String, trim: true, maxlength: 20 }], default: [] },
        capacity: { type: Number, min: 0, max: 20, default: 5 },
        coordinatorOverride: { type: overrideSchema, default: null },
    },
    { timestamps: true },
);

// The directory page filters by department and sorts by name.
advisorSchema.index({ department: 1, name: 1 });
advisorSchema.plugin(toJSONPlugin);

export const Advisor = mongoose.model('Advisor', advisorSchema);