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

app.use(notFound);
app.use(errorHandler); // must be last
