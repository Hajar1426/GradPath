import mongoose from 'mongoose';

// Global settings, one document per group. Today there is one: key "security".
// (The front end keeps them in data.settings as { id: 'security', sessionTimeoutMinutes: 30 }.)
const settingSchema = new mongoose.Schema(
    {
        key: { type: String, required: true, unique: true, trim: true },
        sessionTimeoutMinutes: { type: Number, min: 1, max: 120 },
    },
    { timestamps: true },
);

settingSchema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret) => {
        delete ret._id;
        delete ret.key;
        delete ret.createdAt;
        delete ret.updatedAt;
        return ret;
    },
});

export const Setting = mongoose.model('Setting', settingSchema);
