// Must match the front end: AREAS in src/utils/schedule.js, DAYS in OfferingEditorPage.jsx,
// and COURSE_CODE_PATTERN / TERM_PATTERN in src/utils/importRules.js.
export const OFFERING_AREAS = ['A', 'B', 'C', 'D'];
export const OFFERING_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
export const MAX_SEATS = 200;

export const COURSE_CODE_PATTERN = /^[A-Z]{2,4} \d{3}$/; // ICS 553
export const TERM_PATTERN = /^\d{3}$/; // 261
export const SECTION_PATTERN = /^\d{2}$/; // 01 (the server pads "1" to "01")
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/; // 08:00-09:15

// "ics553" or "ICS  553" -> "ICS 553" (same as normalizeCourseCode on the front end)
export function normalizeCourseCode(value) {
    return String(value ?? '').trim().toUpperCase().replace(/\s+/g, ' ').replace(/^([A-Z]+)(\d)/, '$1 $2');
}

// "08:00-09:15" -> true. Empty means "times not set yet", which is allowed.
export function isValidTimeRange(value) {
    if (value === '') return true;
    if (!TIME_PATTERN.test(value)) return false;
    const [start, end] = value.split('-');
    return start < end;
}

// "Tue Sun" -> "Sun Tue" (week order, no repeats). Returns null if a day is unknown.
export function normalizeDays(value) {
    const chosen = String(value ?? '').split(/\s+/).filter(Boolean);
    if (chosen.some((d) => !OFFERING_DAYS.includes(d))) return null;
    return OFFERING_DAYS.filter((d) => chosen.includes(d)).join(' ');
}
