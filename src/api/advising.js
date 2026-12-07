import { api } from './client';
import { ROLES } from '../data/statusValues';
import { advisors as demoAdvisors } from '../data/advisors';

// Advising routes (server/src/routes/advisors.routes.js and students.routes.js), Member 2.

const sameEmail = (a, b) => Boolean(a && b) && a.toLowerCase() === b.toLowerCase();

// ---- Loading ----

// Every advisor profile. Each one has assignedCount (how many students the advisor has).
export async function fetchAdvisors() {
    const { data } = await api.get('/advisors');
    return data;
}

// The advising records this user may see: staff get the list (an advisor only their own students),
// a student gets only their own record.
export async function fetchStudents(role) {
    try {
        if (role === ROLES.STUDENT) {
            const { data } = await api.get('/students/me');
            return [data];
        }
        const { data } = await api.get('/students');
        return data;
    } catch (error) {
        // 404: the student has no record yet. 403: an advisor account with no linked profile.
        if (error.status === 404 || error.status === 403) return [];
        throw error;
    }
}

// ---- Matching server data to the rest of the app ----
// Other pages and the demo data still use the old ids (adv-1, u-student-1). Like withLocalUser()
// in degreePlans.js, people are matched by email, so a demo advisor or account keeps its old id.
// serverId keeps the database id for saving changes.

export function toLocalAdvisor(advisor, users = []) {
    const demo = demoAdvisors.find((a) => sameEmail(a.email, advisor.email));
    const account = advisor.userId ? users.find((u) => sameEmail(u.email, advisor.email)) : null;
    return {
        ...advisor,
        serverId: advisor.id,
        id: demo?.id ?? advisor.id,
        userId: advisor.userId ? account?.id ?? advisor.userId : null,
    };
}

export function toLocalStudent(student, users = [], advisors = []) {
    const account = users.find((u) => sameEmail(u.email, student.email));
    const advisor = advisors.find((a) => a.serverId === student.advisorId);
    return {
        ...student,
        serverId: student.id,
        userId: account?.id ?? student.userId,
        advisorId: advisor?.id ?? student.advisorId,
    };
}

// ---- Saving ----

// The advisor saves their own profile. Sends only the fields an advisor may change.
export async function saveAdvisorProfile(serverId, profile) {
    const { title, degree, office, officeHours, bio, researchAreas, courses } = profile;
    const { data } = await api.patch(`/advisors/${serverId}`, { title, degree, office, officeHours, bio, researchAreas, courses });
    return data;
}

// The coordinator changes an advisor's number of advisee slots (CCM Faculty, Member 4).
// The server refuses a number below the advisor's current advisees, and writes the audit line
// and the advisor's notification itself.
export async function saveAdvisorCapacity(serverId, capacity) {
    const { data } = await api.patch(`/advisors/${serverId}`, { capacity });
    return data;
}