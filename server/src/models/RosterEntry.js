import mongoose from 'mongoose';
import { DEGREE, STUDY_LOAD } from '../constants/statusValues.js';

// The approved student list (the front end calls it studentRoster).
// A student can only sign up if their email is here. hasAccount becomes true after sign-up.
const rosterEntrySchema = new mongoose.Schema(
    {
        studentNumber: { type: String, default: '', trim: true }, // the university number (can be empty in an import sheet)
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        degree: { type: String, enum: Object.values(DEGREE), required: true },
        nationality: { type: String, default: '', trim: true },
        studyLoadOverride: { type: String, enum: ['', ...Object.values(STUDY_LOAD)], default: '' },
        hasAccount: { type: Boolean, default: false },
        notInLatestSheet: { type: Boolean, default: false }, // set by an import when the student is missing from the new sheet
    },
    { timestamps: true },
);

// Two students cannot share a university number, but any number of rows may leave it empty.
rosterEntrySchema.index({ studentNumber: 1 }, { unique: true, partialFilterExpression: { studentNumber: { $gt: '' } } });

rosterEntrySchema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
    },
});

export const RosterEntry = mongoose.model('RosterEntry', rosterEntrySchema);
