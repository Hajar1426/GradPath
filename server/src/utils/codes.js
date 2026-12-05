import crypto from 'node:crypto';

// A long random code for the activation link and the reset link. Nobody can guess it.
export function generateCode() {
    return crypto.randomBytes(24).toString('hex');
}
