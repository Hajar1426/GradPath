import mongoose from 'mongoose';
import { IMPORT_KINDS } from '../constants/imports.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// One row of the import history (src/data/imports.js on the front end).
// The front end reads the Excel file and sends the counts here; the time of the import is createdAt.
const count = { type: Number, min: 0, default: 0 };

// A row of the file that was not saved, and why (shown on the import result page).
const issueSchema = new mongoose.Schema(
    {
        rowNumber: { type: Number, min: 1, required: true },
        status: { type: String, enum: ['invalid', 'duplicate'], required: true },
        problems: { type: [{ type: String, maxlength: 300 }], default: [] },
    },
    { _id: false },
);

const importSchema = new mongoose.Schema(
    {
        fileName: { type: String, required: true, trim: true, maxlength: 255 },
        kind: { type: String, enum: IMPORT_KINDS, required: true },
        summary: {
            new: count,
            updated: count,
            duplicate: count,
            invalid: count,
        },
        notInSheet: count,
        issues: { type: [issueSchema], default: [] },
        by: { type: String, trim: true, default: '' }, // the coordinator's name, set by the server
    },
    { timestamps: true },
);

importSchema.index({ kind: 1, createdAt: -1 });
importSchema.plugin(toJSONPlugin);

// The collection is called "imports" to match the front end.
export const ImportRecord = mongoose.model('ImportRecord', importSchema, 'imports');