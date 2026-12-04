import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { MAX_UPLOAD_BYTES, UPLOAD_EXTENSIONS } from '../constants/resources.js';

// Uploaded files are saved in server/uploads/ and served at /uploads/<name>.
export const UPLOAD_DIR = path.resolve(import.meta.dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    // A time stamp in front keeps two files with the same name apart.
    filename: (_req, file, cb) => {
        const safe = file.originalname.replace(/[^\w.-]+/g, '-');
        cb(null, `${Date.now()}-${safe}`);
    },
});

function fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (UPLOAD_EXTENSIONS.includes(ext)) return cb(null, true);
    cb(ApiError.badRequest(`Only these files are allowed: ${UPLOAD_EXTENSIONS.join(', ')}`));
}

// Accepts one file in the form field "file".
export const uploadOneFile = multer({ storage, fileFilter, limits: { fileSize: MAX_UPLOAD_BYTES } }).single('file');