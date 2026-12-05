import { programRules } from '../data/programRules';
import { MIN_COURSES_PER_SEMESTER } from './studyRules';
import { validateProgramRequirements } from './validateProgramRequirements';

// Checks of a student's plan, used by the coordinator's "Needs attention" list.
// "Behind plan" is approximate: it only counts courses, not failed courses or transferred credit,
// so it is a reason to look at a student, not a final judgement.
//
// Terms are KFUPM codes: '261' = year 26, semester 1 (Fall), '262' = Spring, '263' = Summer.

// The current term from a date: Aug-Dec -> xx1, Jan-May -> xx2 (of the year before), Jun-Jul -> xx3.
export function currentTerm(date = new Date()) {
    const year = date.getFullYear() % 100;
    const month = date.getMonth() + 1;
    if (month >= 8) return `${year}1`;
    if (month <= 5) return `${String(year - 1).padStart(2, '0')}2`;
    return `${String(year - 1).padStart(2, '0')}3`;
}

// Numbers the regular terms in order: 251 -> 50, 252 -> 51, 261 -> 52.
// A summer term (xx3) counts as the Fall that follows it.
function termIndex(term) {
    const year = Number(term.slice(0, 2));
    return year * 2 + { 1: 0, 2: 1, 3: 2 }[term[2]];
}

// Fall and Spring terms from startTerm up to (not including) the current term. Summer is not counted.
//   regularTermsBefore('242', '261') -> 3   (242, 251, 252)
export function regularTermsBefore(startTerm, term) {
    if (!/^\d{2}[123]$/.test(startTerm ?? '') || !/^\d{2}[123]$/.test(term ?? '')) return 0;
    return Math.max(0, termIndex(term) - termIndex(startTerm));
}

// Coursework courses the program needs: coursework credits / 3 (MS CS: 24 / 3 = 8 courses).
export function requiredCourses(program) {
    const credits = programRules[program]?.courseworkCredits;
    return credits ? Math.round(credits / 3) : null;
}

// Courses the student has finished: the courses in the plan's historical terms.
export function completedCourses(plan) {
    return (plan?.terms ?? []).filter((t) => t.type === 'historical').reduce((sum, t) => sum + (t.courses?.length ?? 0), 0);
}

// Courses planned for one term.
export function plannedCourses(plan, term) {
    return plan?.terms?.find((t) => t.term === term)?.courses?.length ?? 0;
}

// The area rules from validateProgramRequirements.js (Member 3), the same checks the student sees
// in the plan builder: major-area courses and breadth (MS: one outside A and B, one from C or D;
// PhD: breadth across two areas other than the major).
const AREA_RULE_IDS = new Set([
    'major-area-electives', 'general-outside-ab', 'general-from-cd',
    'phd-major-area-courses', 'phd-breadth-courses', 'phd-breadth-areas', 'phd-general-outside-areas',
]);

// Coursework courses in the whole plan (done and planned), without seminar, thesis and dissertation.
function plannedCoursework(plan) {
    const rule = programRules[plan.program] ?? {};
    const notCoursework = new Set([rule.seminar, rule.thesis, rule.preDissertation, rule.dissertation].filter(Boolean));
    const codes = new Set((plan.terms ?? []).flatMap((t) => t.courses ?? []));
    return [...codes].filter((code) => !notCoursework.has(code)).length;
}

// Area rules the plan breaks. Only checked once the plan holds all the courses the program needs:
// before that, a missing area course may simply not be chosen yet.
export function brokenAreaRules(plan, courses = []) {
    const required = requiredCourses(plan.program);
    if (!required || !plan.majorArea || plannedCoursework(plan) < required) return [];
    return validateProgramRequirements(plan.program, plan.majorArea, plan.terms ?? [], courses)
        .filter((r) => r.type === 'requirement' && AREA_RULE_IDS.has(r.id) && !r.met)
        .map((r) => r.label);
}

// The reasons a student needs attention because of their plan.
// student: { program, startTerm, studyLoad }   plan: the student's degree plan, or undefined.
// courses: the course catalog (for the area of each course).
// Returns a list of { issue, detail }.
export function progressIssues(student, plan, term = currentTerm(), courses = []) {
    if (!plan) return [{ issue: 'no_plan', detail: 'No degree plan yet' }];

    const issues = [];
    const minPerTerm = MIN_COURSES_PER_SEMESTER[student.studyLoad] ?? 1;

    // Behind: fewer courses done than (terms so far x minimum load), never more than the program needs.
    const required = requiredCourses(plan.program ?? student.program);
    const done = completedCourses(plan);
    const expected = Math.min(regularTermsBefore(student.startTerm, term) * minPerTerm, required ?? Infinity);
    if (done < expected) issues.push({ issue: 'behind_plan', detail: `${done} of ${expected} expected courses done` });

    // Low load: this term has fewer planned courses than the minimum (summer is not checked).
    const planned = plannedCourses(plan, term);
    if (term[2] !== '3' && done < (required ?? Infinity) && planned < minPerTerm) {
        issues.push({ issue: 'low_load', detail: `${planned} planned in term ${term}, minimum ${minPerTerm}` });
    }

    // Area rules: the full plan does not meet the major-area or breadth rules.
    const broken = brokenAreaRules(plan, courses);
    if (broken.length) issues.push({ issue: 'area_rules', detail: broken.join('; ') });
    return issues;
}
