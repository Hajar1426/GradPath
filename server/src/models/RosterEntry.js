import mongoose from 'mongoose';
import { DEGREE } from '../constants/statusValues.js';

// The approved student list (the front end calls it studentRoster).
// A student can only sign up if their email is here. hasAccount becomes true after sign-up.
const rosterEntrySchema = new mongoose.Schema(
    {
        studentNumber: { type: String, required: true, unique: true, trim: true }, // the university number
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        degree: { type: String, enum: Object.values(DEGREE), required: true },
        nationality: { type: String, default: '', trim: true },
        studyLoadOverride: { type: String, default: '' },
        hasAccount: { type: Boolean, default: false },
    },
    { timestamps: true },
);

rosterEntrySchema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
    },
});

export const RosterEntry = mongoose.model('RosterEntry', rosterEntrySchema);
