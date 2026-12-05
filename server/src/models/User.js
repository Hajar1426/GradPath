import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';

// One document per account. Same fields as src/data/users.js on the front end,
// except the password: only a bcrypt hash is stored, never the password itself.
const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: {
            type: String,
            required: true,
            unique: true, // no two accounts with the same email (a duplicate gives a 409)
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@kfupm\.edu\.sa$/, 'Use a university email ending in @kfupm.edu.sa'],
        },
        // select: false means a normal query never returns these fields.
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: Object.values(ROLES), required: true },
        status: { type: String, enum: Object.values(ACCOUNT_STATUS), default: ACCOUNT_STATUS.PENDING },
        // The two checkboxes on the Settings page.
        preferences: {
            emailUpdates: { type: Boolean, default: true },
            announcements: { type: Boolean, default: true },
        },
        activationCode: { type: String, default: null, select: false },
        resetCode: { type: String, default: null, select: false },
        resetExpiresAt: { type: Date, default: null, select: false },
    },
    { timestamps: true },
);

// Compares a typed password with the stored hash.
userSchema.methods.checkPassword = function checkPassword(plain) {
    return bcrypt.compare(plain, this.passwordHash);
};

// Turns a typed password into a hash. 10 is how much work bcrypt does (higher = slower and safer).
userSchema.statics.hashPassword = function hashPassword(plain) {
    return bcrypt.hash(plain, 10);
};

// Like the shared toJSON plugin (id instead of _id), but it also removes every secret field,
// so a password hash or a code can never be sent to the browser by mistake.
userSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.passwordHash;
        delete ret.activationCode;
        delete ret.resetCode;
        delete ret.resetExpiresAt;
        return ret;
    },
});

export const User = mongoose.model('User', userSchema);
