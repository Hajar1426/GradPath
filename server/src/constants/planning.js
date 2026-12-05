// Program keys come from the front end (src/data/programRules.js), so both sides use the same values.
// Same idea as statusValues.js in this folder.
export { PROGRAMS } from '../../../src/data/programRules.js';

// A term in a plan is either already completed (historical) or future planning (planned).
export const TERM_TYPES = ['historical', 'planned'];

// What an advisor can decide about a submitted plan.
export const PLAN_DECISIONS = ['approved', 'changes_requested'];