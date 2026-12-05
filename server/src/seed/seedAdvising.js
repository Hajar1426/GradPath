// Demo advisor profiles and advising records (Member 2).
// Run AFTER the demo accounts exist:   npm run seed:users   then   npm run seed:advising
// It replaces everything in the advisors and students collections.
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Advisor } from '../models/Advisor.js';
import { Student } from '../models/Student.js';
// The same advisor profiles the front end shows in demo mode.
import { advisors as demoAdvisors } from '../../../src/data/advisors.js';

if (env.isProduction) {
    console.error('Refusing to seed demo advising data in production.');
    process.exit(1);
}

// Same records as src/data/students.js. advisorId is the demo advisor id (adv-1 ...).
const demoStudents = [
    { advisorId: 'adv-1', program: 'phd_computer_science', name: 'Sara Alharbi', email: 'student@kfupm.edu.sa', studentNumber: '202011111', degree: 'phd', nationality: 'Saudi Arabia', startTerm: '242' },
    { advisorId: 'adv-1', program: 'ms_computer_science', name: 'Faris Alghamdi', email: 'faris.alghamdi@kfupm.edu.sa', studentNumber: '202355512', degree: 'ms', nationality: 'Egypt', startTerm: '251' },
    { advisorId: 'adv-3', program: 'ms_computer_science', name: 'Noura Alshehri', email: 'noura.alshehri@kfupm.edu.sa', studentNumber: '202244421', degree: 'ms', nationality: 'Saudi Arabia', startTerm: '241' },
    { advisorId: 'adv-2', program: 'ms_computer_science', name: 'Ahmed Khan', email: 'ahmed.khan@kfupm.edu.sa', studentNumber: '202366631', degree: 'ms', nationality: 'Pakistan', startTerm: '251' },
    { advisorId: 'adv-2', program: 'phd_computer_science', name: 'Rana Alghamdi', email: 'rana.alghamdi@kfupm.edu.sa', studentNumber: '202133345', degree: 'phd', nationality: 'Saudi Arabia', startTerm: '232' },
    { advisorId: 'adv-2', program: 'ms_security', name: 'Yousef Alharthi', email: 'yousef.alharthi@kfupm.edu.sa', studentNumber: '202377712', degree: 'ms', nationality: 'Saudi Arabia', startTerm: '252' },
    { advisorId: 'adv-2', program: 'ms_computer_science', name: 'Mariam Hassan', email: 'mariam.hassan@kfupm.edu.sa', studentNumber: '202288854', degree: 'ms', nationality: 'Sudan', startTerm: '242' },
    { advisorId: 'adv-3', program: 'ms_computer_science', name: 'Khalid Alotaibi', email: 'khalid.alotaibi@kfupm.edu.sa', studentNumber: '202399913', degree: 'ms', nationality: 'Saudi Arabia', startTerm: '252' },
    { advisorId: 'adv-3', program: 'phd_computer_science', name: 'Huda Rahman', email: 'huda.rahman@kfupm.edu.sa', studentNumber: '202111176', degree: 'phd', nationality: 'India', startTerm: '231' },
    { advisorId: 'adv-3', program: 'ms_security', name: 'Abdullah Alqahtani', email: 'abdullah.alqahtani@kfupm.edu.sa', studentNumber: '202322287', degree: 'ms', nationality: 'Saudi Arabia', startTerm: '251' },
    { advisorId: 'adv-3', program: 'ms_computer_science', name: 'Lina Haddad', email: 'lina.haddad@kfupm.edu.sa', studentNumber: '202344490', degree: 'ms', nationality: 'Jordan', startTerm: '251' },
];

try {
    await connectDB(env.mongoUri);
    await Promise.all([Advisor.deleteMany({}), Student.deleteMany({})]);

    // 1. Advisors. An advisor is linked to an account when one exists with the same email.
    const advisorIdByDemoId = {};
    for (const demo of demoAdvisors) {
        const account = await User.findOne({ email: demo.email });
        const { name, email, title, degree, department, office, officeHours, bio, researchAreas, courses, capacity } = demo;
        const advisor = await Advisor.create({
            userId: account?._id ?? null,
            name, email, title, degree, department, office, officeHours, bio, researchAreas, courses, capacity,
        });
        advisorIdByDemoId[demo.id] = advisor._id;
    }
    console.log(`advisors: ${demoAdvisors.length} documents`);

    // 2. Advising records. Database ids differ between databases, so accounts are found by email.
    let created = 0;
    for (const { advisorId, ...record } of demoStudents) {
        const account = await User.findOne({ email: record.email });
        if (!account) {
            console.warn(`Skipped ${record.email}: no account. Run "npm run seed:users" first.`);
            continue;
        }
        await Student.create({ ...record, userId: account._id, advisorId: advisorIdByDemoId[advisorId] ?? null });
        created += 1;
    }
    console.log(`students: ${created} documents`);
    console.log('Seed finished.');
} catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}