import mongoose from 'mongoose';
import { DEGREE } from '../constants/statusValues.js';
import { PROGRAMS } from '../constants/planning.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// One advising record per student: which advisor they have, plus the details the advisor pages show.
// Same fields as src/data/students.js on the front end.
const studentSchema = new mongoose.Schema(
    {
        // The student's sign-in account. One advising record per account.
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        // The assigned advisor. null until the coordinator assigns one.
        advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advisor', default: null },
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@kfupm\.edu\.sa$/, 'Use a university email ending in @kfupm.edu.sa'],
        },
        studentNumber: {
            type: String,
            required: true,
            unique: true,
            match: [/^\d{9}$/, 'Student number must be 9 digits'],
        },
        program: { type: String, enum: Object.values(PROGRAMS), required: true },
        degree: { type: String, enum: Object.values(DEGREE), required: true },
        nationality: { type: String, trim: true, maxlength: 60, default: '' },
        startTerm: { type: String, match: [/^\d{3}$/, 'Start term must be 3 digits, like 251'], required: true },
    },
    { timestamps: true },
);

// The advisor pages and the capacity page look students up by advisor.
studentSchema.index({ advisorId: 1, name: 1 });
studentSchema.plugin(toJSONPlugin);

export const Student = mongoose.model('Student', studentSchema);