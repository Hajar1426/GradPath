// Loads the demo data into MongoDB: npm run seed
// It REPLACES the documents in the collections listed below, and leaves every other collection alone.
// Each member adds their own collections to SEEDS.
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { Announcement } from '../models/Announcement.js';
import { Resource } from '../models/Resource.js';
import { ImportRecord } from '../models/ImportRecord.js';
import { CapacityOverride } from '../models/CapacityOverride.js';
import { Offering } from '../models/Offering.js';
import { Course } from '../models/Course.js';

const SEED_DIR = path.resolve(import.meta.dirname, '../../seed-data');

// model + JSON file in server/seed-data/
const SEEDS = [
    { model: Announcement, file: 'announcements.json' }, // Member 4
    { model: Resource, file: 'resources.json' }, // Member 4
    { model: ImportRecord, file: 'imports.json' }, // Member 4
    { model: CapacityOverride, file: 'capacityOverrides.json' }, // Member 4
    { model: Offering, file: 'offerings.json' }, // Member 4
    { model: Course, file: 'courses.json' }, // Member 3 
];

try {
    await connectDB(env.mongoUri);
    for (const { model, file } of SEEDS) {
        const docs = JSON.parse(fs.readFileSync(path.join(SEED_DIR, file), 'utf8'));
        await model.deleteMany({});
        // timestamps: false keeps the createdAt / updatedAt dates from the file
        await model.insertMany(docs, { timestamps: false });
        console.log(`${model.collection.name}: ${docs.length} documents`);
    }
    console.log('Seed finished.');
} catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}