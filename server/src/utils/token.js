import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// A token is a signed note that says "this is user X". The browser keeps it and sends it back
// on every request. Only the server knows JWT_SECRET, so nobody else can make a valid one.
export function signToken(user) {
    return jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function verifyToken(token) {
    return jwt.verify(token, env.jwtSecret); // throws if the token is fake or expired
}
