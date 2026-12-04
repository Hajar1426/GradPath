import mongoose from 'mongoose';
import { env } from '../config/env.js';
import multer from 'multer';
import { MAX_UPLOAD_BYTES } from '../constants/resources.js';

// Every error ends here and leaves in the same shape:
// { "error": { "message": "...", "details": [...] } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
    let status = err.status || 500;
    let message = err.message || 'Something went wrong';
    let details = err.details;

    if (err instanceof mongoose.Error.ValidationError) {
        status = 400;
        message = 'Some fields are not valid';
        details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    } else if (err instanceof mongoose.Error.CastError) {
        status = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    } else if (err.code === 11000) {
        status = 409;
        message = `Already exists: ${Object.keys(err.keyValue ?? {}).join(', ')}`;
    } else if (err instanceof multer.MulterError) {
        status = 400;
        message = err.code === 'LIMIT_FILE_SIZE'
            ? `The file is too large (${MAX_UPLOAD_BYTES / 1024 / 1024} MB max)`
            : `Upload failed: ${err.message}`;
    } else if (err.type === 'entity.parse.failed') {
        status = 400;
        message = 'The request body is not valid JSON';
    }

    if (status >= 500) {
        console.error(err);
        if (env.isProduction) message = 'Something went wrong';
    }

    res.status(status).json({ error: { message, ...(details && { details }) } });
}
