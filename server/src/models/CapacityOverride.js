import mongoose from 'mongoose';
import { AVAILABILITY } from '../constants/statusValues.js';
import { OVERRIDE_ACTIONS } from '../constants/capacityOverrides.js';
import { toJSONPlugin } from '../utils/toJSON.js';

// One line of an advisor's availability override history (src/data/capacityOverrides.js on the front end).
// "set" puts an override in place (value + reason); "removed" takes it away. The time is createdAt.
const overrideSchema = new mongoose.Schema(
    {
        // Text for now. It becomes a reference to the Advisor model when Member 2 adds it.
        advisorId: { type: String, required: true, trim: true },
        action: { type: String, enum: OVERRIDE_ACTIONS, required: true },
        value: {
            type: String,
            enum: Object.values(AVAILABILITY),
            required() { return this.action === 'set'; },
        },
        reason: {
            type: String,
            trim: true,
            maxlength: 500,
            required() { return this.action === 'set'; },
        },
        // Who made the change. Filled from the signed-in user once auth (Member 1) is on the server.
        by: { type: String, trim: true, default: '' },
    },
    { timestamps: true },
);

overrideSchema.index({ advisorId: 1, createdAt: -1 });
overrideSchema.plugin(toJSONPlugin);

export const CapacityOverride = mongoose.model('CapacityOverride', overrideSchema, 'capacityOverrides');