import { IMPORT_ROW_STATUS } from '../data/statusValues';
import { normalizeDegree, normalizeStudyLoad } from './studyRules';
import { getEmailError } from './emailRules';

// The real sheets are not final. Change the accepted header names here only.
export const IMPORT_KINDS = {
    students: {
        label: 'Approved student list',
        description: 'Controls who can sign up. Columns: Student ID, Full name, Email, Degree, Nationality, Study load (optional).',
        sample: '/samples/approved-students-sample.xlsx',
        columns: {
            studentNumber: ['student id', 'id', 'student number'],
            name: ['full name', 'name', 'student name'],
            email: ['email', 'university email', 'e-mail'],
            degree: ['degree', 'program level'],
            nationality: ['nationality', 'country'],
            studyLoad: ['study load', 'load'],
        },
        required: ['name', 'email', 'degree'],
    },
    offerings: {
        label: 'Course offerings',
        description: 'Adds or updates offerings as drafts. Columns: Course code, Title, Term, Section, Instructor, Days, Time, Seats.',
        sample: '/samples/course-offerings-sample.xlsx',
        columns: {
            courseCode: ['course code', 'course', 'code'],
            title: ['title', 'course title'],
            area: ['area'],
            term: ['term'],
            section: ['section'],
            instructor: ['instructor', 'teacher'],
            days: ['days'],
            time: ['time'],
            seats: ['seats', 'capacity'],
        },
        required: ['courseCode', 'term'],
    },
};

const clean = (value) => String(value ?? '').trim();

// Finds which sheet column holds each field. Returns { fieldMap, missing }.
export function mapColumns(kind, headers) {
    const { columns, required } = IMPORT_KINDS[kind];
    const lower = headers.map((h) => clean(h).toLowerCase());
    const fieldMap = {};
    Object.entries(columns).forEach(([field, names]) => {
        const index = lower.findIndex((h) => names.includes(h));
        if (index !== -1) fieldMap[field] = headers[index];
    });
    const missing = required.filter((field) => !fieldMap[field]);
    return { fieldMap, missing };
}

function pick(row, fieldMap) {
    const out = {};
    Object.entries(fieldMap).forEach(([field, header]) => {
        out[field] = clean(row[header]);
    });
    return out;
}

// ----- Students -----
function checkStudent(values) {
    const problems = [];
    if (!values.name) problems.push('Name is missing');
    const emailError = getEmailError(values.email ?? '');
    if (emailError) problems.push(values.email ? 'Email is not a university email' : 'Email is missing');
    if (!normalizeDegree(values.degree)) problems.push(`Unknown degree "${values.degree || 'empty'}"`);
    if (values.studyLoad && !normalizeStudyLoad(values.studyLoad)) problems.push(`Unknown study load "${values.studyLoad}"`);
    return problems;
}

export function buildStudentPreview(rows, fieldMap, roster) {
    const seen = new Set();
    const existing = new Map(roster.map((r) => [r.email.trim().toLowerCase(), r]));
    return rows.map((row, index) => {
        const values = pick(row, fieldMap);
        const email = (values.email ?? '').toLowerCase();
        const problems = checkStudent(values);
        let status;
        if (problems.length) status = IMPORT_ROW_STATUS.INVALID;
        else if (seen.has(email)) status = IMPORT_ROW_STATUS.DUPLICATE;
        else if (existing.has(email)) status = IMPORT_ROW_STATUS.UPDATED;
        else status = IMPORT_ROW_STATUS.NEW;
        if (!problems.length) seen.add(email);
        return {
            rowNumber: index + 2, // +1 for the header row, +1 because sheets count from 1
            key: email,
            values: { ...values, email },
            status,
            problems: status === IMPORT_ROW_STATUS.DUPLICATE ? ['Same email appears earlier in the file'] : problems,
        };
    });
}

// Writes the confirmed rows into the roster. Never resets hasAccount, never deletes anyone.
export function applyStudentImport(roster, preview) {
    const usable = preview.filter((p) => p.status === IMPORT_ROW_STATUS.NEW || p.status === IMPORT_ROW_STATUS.UPDATED);
    const byEmail = new Map(usable.map((p) => [p.key, p.values]));
    const updated = roster.map((r) => {
        const values = byEmail.get(r.email.trim().toLowerCase());
        if (!values) return { ...r, notInLatestSheet: true };
        byEmail.delete(r.email.trim().toLowerCase());
        return {
            ...r,
            studentNumber: values.studentNumber || r.studentNumber,
            name: values.name,
            degree: normalizeDegree(values.degree),
            nationality: values.nationality || r.nationality,
            // A blank study-load cell keeps the current value. Saved as 'full_time' / 'part_time'.
            studyLoadOverride: normalizeStudyLoad(values.studyLoad) || r.studyLoadOverride || '',
            notInLatestSheet: false,
            // hasAccount is kept as it was
        };
    });
    const stamp = Date.now();
    const added = [...byEmail.values()].map((values, i) => ({
        id: `r-${stamp}-${i}`,
        studentNumber: values.studentNumber ?? '',
        name: values.name,
        email: values.email,
        degree: normalizeDegree(values.degree),
        nationality: values.nationality ?? '',
        studyLoadOverride: normalizeStudyLoad(values.studyLoad) || '',
        hasAccount: false,
        notInLatestSheet: false,
    }));
    const notInSheet = updated.filter((r) => r.notInLatestSheet).length;
    return { list: [...updated, ...added], notInSheet };
}

// ----- Offerings -----
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;
export const TERM_PATTERN = /^\d{3}$/;
export const COURSE_CODE_PATTERN = /^[A-Z]{2,4} \d{3}$/;

export function normalizeCourseCode(value) {
    return clean(value).toUpperCase().replace(/\s+/g, ' ').replace(/^([A-Z]+)(\d)/, '$1 $2');
}

export function checkTime(value) {
    if (!TIME_PATTERN.test(value)) return false;
    const [start, end] = value.split('-');
    return start < end;
}

function offeringKey(v) {
    return `${v.courseCode}|${v.term}|${v.section || '01'}`;
}

const OFFERING_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const MAX_SEATS = 200;

// "Tue, Sun" -> "Sun Tue". Returns null if a day is unknown. Same rule as the server.
function normalizeDays(value) {
    const chosen = String(value ?? '').split(/[\s,]+/).filter(Boolean).map((d) => d.charAt(0).toUpperCase() + d.slice(1, 3).toLowerCase());
    if (chosen.some((d) => !OFFERING_DAYS.includes(d))) return null;
    return OFFERING_DAYS.filter((d) => chosen.includes(d)).join(' ');
}

// The same checks as the server (server/src/validators/offerings.validators.js),
// so a row the preview accepts is never refused when it is saved.
function checkOffering(values, rawDays) {
    const problems = [];
    if (!COURSE_CODE_PATTERN.test(values.courseCode)) problems.push(`Course code "${values.courseCode || 'empty'}" should look like ICS 553`);
    if (!values.title) problems.push('Title is missing, and this course is not in the course catalog');
    if (!TERM_PATTERN.test(values.term)) problems.push(`Term "${values.term || 'empty'}" should be 3 digits, like 261`);
    if (!['A', 'B', 'C', 'D'].includes(values.area)) problems.push(`Area "${values.area}" should be A, B, C or D`);
    if (!/^\d{2}$/.test(values.section)) problems.push(`Section "${values.section}" should be a number, like 01`);
    if (values.days === null) problems.push(`Days "${rawDays}" can only be Sun, Mon, Tue, Wed, Thu`);
    if (values.time && !checkTime(values.time)) problems.push(`Time "${values.time}" should look like 08:00-09:15, with the end after the start`);
    if (values.days && !values.time) problems.push('Days are set but the time is missing');
    if (values.time && values.days === '') problems.push('Time is set but the days are missing');
    if (values.seats !== '' && values.seats !== undefined && (!/^\d+$/.test(values.seats) || Number(values.seats) > MAX_SEATS)) {
        problems.push(`Seats must be a whole number from 0 to ${MAX_SEATS}`);
    }
    return problems;
}

// courses: the course catalog. A blank title or area in the sheet is taken from it.
export function buildOfferingPreview(rows, fieldMap, offerings, courses = []) {
    const seen = new Set();
    const existing = new Set(offerings.map((o) => offeringKey(o)));
    const catalog = new Map(courses.map((c) => [c.code, c]));
    return rows.map((row, index) => {
        const raw = pick(row, fieldMap);
        const courseCode = normalizeCourseCode(raw.courseCode);
        const course = catalog.get(courseCode);
        const values = {
            ...raw,
            courseCode,
            title: raw.title || course?.title || '',
            area: (raw.area || course?.area || 'A').toUpperCase(),
            section: (raw.section || '01').padStart(2, '0'),
            days: raw.days ? normalizeDays(raw.days) : '',
        };
        const problems = checkOffering(values, raw.days);
        const key = offeringKey(values);
        let status;
        if (problems.length) status = IMPORT_ROW_STATUS.INVALID;
        else if (seen.has(key)) status = IMPORT_ROW_STATUS.DUPLICATE;
        else if (existing.has(key)) status = IMPORT_ROW_STATUS.UPDATED;
        else status = IMPORT_ROW_STATUS.NEW;
        if (!problems.length) seen.add(key);
        return {
            rowNumber: index + 2,
            key,
            values,
            status,
            problems: status === IMPORT_ROW_STATUS.DUPLICATE ? ['Same course, term and section appear earlier in the file'] : problems,
        };
    });
}

// The rows the server saves: new and updated ones only (not invalid or duplicate).
// POST /api/offerings/import saves new ones as drafts and keeps the status of updated ones.
export function offeringImportRows(preview) {
    return preview
        .filter((p) => p.status === IMPORT_ROW_STATUS.NEW || p.status === IMPORT_ROW_STATUS.UPDATED)
        .map(({ values: v }) => ({
            courseCode: v.courseCode,
            title: v.title,
            area: v.area,
            term: v.term,
            section: v.section,
            instructor: v.instructor ?? '',
            days: v.days ?? '',
            time: v.time ?? '',
            seats: v.seats === '' || v.seats === undefined ? 0 : Number(v.seats),
        }));
}

export function summarize(preview) {
    const summary = { new: 0, updated: 0, duplicate: 0, invalid: 0 };
    preview.forEach((p) => {
        summary[p.status] += 1;
    });
    return summary;
}