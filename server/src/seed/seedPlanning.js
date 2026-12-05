// Demo degree plans, plan versions and course authorization requests.
// Run AFTER the demo accounts exist:   npm run seed:users   then   npm run seed:planning
// It replaces everything in these three collections.
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { AUTHORIZATION_STATUS, PLAN_STATUS } from '../constants/statusValues.js';
import { PROGRAMS } from '../constants/planning.js';
import { User } from '../models/User.js';
import { DegreePlan } from '../models/DegreePlan.js';
import { PlanVersion } from '../models/PlanVersion.js';
import { CourseAuthorization } from '../models/CourseAuthorization.js';

if (env.isProduction) {
    console.error('Refusing to seed demo planning data in production.');
    process.exit(1);
}

await connectDB(env.mongoUri);

// Database ids differ between databases, so demo users are found by email.
async function idOf(email) {
    const user = await User.findOne({ email });
    if (!user) throw new Error(`${email} not found. Run "npm run seed:users" first.`);
    return user._id;
}

try {
    const sara = await idOf('student@kfupm.edu.sa');
    const faris = await idOf('faris.alghamdi@kfupm.edu.sa');
    const advisor = await idOf('advisor@kfupm.edu.sa');
    const coordinator = await idOf('coordinator@kfupm.edu.sa');

    await Promise.all([DegreePlan.deleteMany({}), PlanVersion.deleteMany({}), CourseAuthorization.deleteMany({})]);

    // 1. Sara: PhD plan submitted, waiting for the advisor (same terms as src/data/degreePlans.js)
    const saraTerms = [
        { term: '251', type: 'historical', courses: ['ICS 553', 'ICS 531', 'ICS 570'] },
        { term: '261', type: 'planned', courses: ['ICS 557', 'ICS 611'] },
        { term: '262', type: 'planned', courses: [] },
        { term: '271', type: 'planned', courses: [] },
    ];
    const saraPlan = await DegreePlan.create({
        userId: sara, program: PROGRAMS.PHD_CS, majorArea: 'A',
        status: PLAN_STATUS.SUBMITTED, currentVersion: 1, terms: saraTerms,
    });
    await PlanVersion.create({ planId: saraPlan._id, version: 1, terms: saraTerms, submittedAt: new Date('2026-11-14T09:00:00Z') });

    // 2. Faris: MS CS plan sent back by the advisor with a comment
    const farisTerms = [
        { term: '251', type: 'historical', courses: ['ICS 535', 'ICS 553'] },
        { term: '261', type: 'planned', courses: ['ICS 541', 'ICS 570', 'ICS 500'] },
    ];
    const farisPlan = await DegreePlan.create({
        userId: faris, program: PROGRAMS.MS_CS, majorArea: 'B',
        status: PLAN_STATUS.CHANGES_REQUESTED, currentVersion: 1, terms: farisTerms,
    });
    const decidedAt = new Date('2026-11-20T11:00:00Z');
    await PlanVersion.create({
        planId: farisPlan._id, version: 1, terms: farisTerms,
        submittedAt: new Date('2026-11-18T10:00:00Z'),
        decision: 'changes_requested', decidedAt, decidedBy: advisor,
        comments: [{ authorId: advisor, text: 'Add a second Area B course in 262.', at: decidedAt }],
    });

    // 3. Sara's authorization requests (same as src/data/courseAuthorizations.js)
    await CourseAuthorization.create([
        { studentId: sara, courseCode: 'ICS 571', term: '261', reason: 'I need client-server programming for my thesis topic and have taken the undergraduate prerequisite.' },
        { studentId: sara, courseCode: 'SWE 536', term: '261', reason: 'Elective from another area, recommended by my advisor.' },
        {
            studentId: sara, courseCode: 'ICS 553', term: '252', reason: 'The section was full.',
            status: AUTHORIZATION_STATUS.APPROVED, note: 'Approved. Continue in the university portal.',
            decidedAt: new Date('2026-02-03T11:00:00Z'), decidedBy: coordinator,
        },
    ]);

    console.log('Seeded 2 degree plans, 2 plan versions and 3 authorization requests.');
} catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}