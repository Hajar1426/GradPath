import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { ACCOUNT_STATUS, ROLES } from '../constants/statusValues.js';
import { User } from '../models/User.js';

// Puts the demo accounts from src/data/users.js into MongoDB. Run it with: npm run seed
// It is safe to run again: an account with the same email is updated, not duplicated.
// The password is hashed first. Demo passwords only: never put real passwords in this file.
const DEMO_USERS = [
    { name: 'Sara Alharbi', email: 'student@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Yahya Osais', email: 'advisor@kfupm.edu.sa', password: 'demo1234', role: ROLES.ADVISOR, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Saajjad', email: 'coordinator@kfupm.edu.sa', password: 'demo1234', role: ROLES.COORDINATOR, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'System Admin', email: 'admin@kfupm.edu.sa', password: 'demo1234', role: ROLES.ADMIN, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Abdullah Sultan', email: 'dean@kfupm.edu.sa', password: 'demo1234', role: ROLES.DEAN, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Malak Baslyman', email: 'chairperson@kfupm.edu.sa', password: 'demo1234', role: ROLES.CHAIRPERSON, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Mohammad Waleed Shinwari', email: 'chairperson1@kfupm.edu.sa', password: 'demo1234', role: ROLES.CHAIRPERSON, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Yasser Almoghathawi', email: 'chairperson2@kfupm.edu.sa', password: 'demo1234', role: ROLES.CHAIRPERSON, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Dr. Monther Alfuraidan', email: 'chairperson3@kfupm.edu.sa', password: 'demo1234', role: ROLES.CHAIRPERSON, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Faris Alghamdi', email: 'faris.alghamdi@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Noura Alshehri', email: 'noura.alshehri@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Ahmed Khan', email: 'ahmed.khan@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Rana Alghamdi', email: 'rana.alghamdi@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Yousef Alharthi', email: 'yousef.alharthi@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Mariam Hassan', email: 'mariam.hassan@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Khalid Alotaibi', email: 'khalid.alotaibi@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Huda Rahman', email: 'huda.rahman@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Abdullah Alqahtani', email: 'abdullah.alqahtani@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
    { name: 'Lina Haddad', email: 'lina.haddad@kfupm.edu.sa', password: 'demo1234', role: ROLES.STUDENT, status: ACCOUNT_STATUS.ACTIVE },
];

if (env.isProduction) {
    console.error('Refusing to seed demo accounts in production.');
    process.exit(1);
}

await connectDB(env.mongoUri);
for (const { password, ...account } of DEMO_USERS) {
    await User.findOneAndUpdate(
        { email: account.email },
        { ...account, passwordHash: await User.hashPassword(password) },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true },
    );
}
console.log(`Seeded ${DEMO_USERS.length} demo accounts.`);
await mongoose.disconnect();
