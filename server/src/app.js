import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { UPLOAD_DIR } from './middleware/upload.js';

// The app is built here and started in server.js, so tests can import it without opening a port.
export const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRoutes);
app.use('/uploads', express.static(UPLOAD_DIR)); // files uploaded for course resources

// In production the API also serves the built front end (the "dist" folder made by `npm run build`),
// so the whole site lives at one address. Any non-API address returns index.html and React Router takes over.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^\/(?!api(\/|$)|uploads(\/|$)).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler); // must be last
