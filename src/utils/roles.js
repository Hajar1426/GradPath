import { ROLES } from '../data/statusValues';

// Roles that have their own set of pages.
export const BASE_ROLES = [ROLES.STUDENT, ROLES.ADVISOR, ROLES.COORDINATOR, ROLES.ADMIN];

// Roles that see everything the coordinator sees, but cannot change anything.
export const VIEW_ONLY_ROLES = [ROLES.DEAN, ROLES.CHAIRPERSON];

// Who may open each group of pages.
export const ROLES_WITH_ACCESS = {
    [ROLES.STUDENT]: [ROLES.STUDENT],
    [ROLES.ADVISOR]: [ROLES.ADVISOR],
    [ROLES.COORDINATOR]: [ROLES.COORDINATOR, ...VIEW_ONLY_ROLES],
    [ROLES.ADMIN]: [ROLES.ADMIN],
};

export const HOME_BY_ROLE = {
    [ROLES.STUDENT]: '/student',
    [ROLES.ADVISOR]: '/advisor',
    [ROLES.COORDINATOR]: '/coordinator',
    [ROLES.ADMIN]: '/admin',
    [ROLES.DEAN]: '/coordinator',
    [ROLES.CHAIRPERSON]: '/coordinator',
};

// Labels follow the Figma coordinator screens (labelOf shows the text after the last dot).
const COORDINATOR_NAV = [
    { to: '/coordinator', label: 'nav.Home Page' },
    { to: '/coordinator/statistics', label: 'nav.statistics' },
    { to: '/coordinator/offerings', label: 'nav.Courses & Schedule' },
    { to: '/coordinator/capacity', label: 'nav.CCM Faculty' },
    { to: '/coordinator/students', label: 'nav.students' },
    { to: '/coordinator/import', label: 'nav.import' },
    { to: '/coordinator/resources', label: 'nav.Course Resources' },
    { to: '/coordinator/announcements', label: 'nav.announcements' },
    { to: '/notifications', label: 'nav.notifications' },
    { to: '/settings', label: 'nav.settings' },
    { to: '/coordinator/plans', label: 'nav.degree plans' },
];

export const NAV_BY_ROLE = {
    [ROLES.STUDENT]: [
        { to: '/student', label: 'nav.dashboard' },
        { to: '/student/advisors', label: 'nav.advisors' },
        { to: '/student/plan', label: 'nav.plan' },
        { to: '/student/reports', label: 'nav.reports' },
        { to: '/student/resources', label: 'nav.resources' },
        { to: '/student/profile', label: 'nav.profile', hidden: true },
        { to: '/announcements', label: 'nav.announcements' },
        { to: '/notifications', label: 'nav.notifications' },
        { to: '/settings', label: 'nav.settings' },
    ],
[ROLES.ADVISOR]: [
    { to: '/advisor', label: 'nav.dashboard' },
    { to: '/advisor/students', label: 'nav.students' },
    { to: '/advisor/plans', label: 'nav.degree plans' },
    { to: '/advisor/reports', label: 'nav.reports' },
    { to: '/advisor/alerts', label: 'nav.alerts' },
    { to: '/advisor/profile', label: 'nav.profile', hidden: true },
    { to: '/announcements', label: 'nav.announcements' },
    { to: '/notifications', label: 'nav.notifications' },
    { to: '/settings', label: 'nav.settings' },
],
    [ROLES.COORDINATOR]: COORDINATOR_NAV,
    [ROLES.DEAN]: COORDINATOR_NAV,
    [ROLES.CHAIRPERSON]: COORDINATOR_NAV,
    [ROLES.ADMIN]: [
        { to: '/admin', label: 'nav.dashboard' },
        { to: '/admin/users', label: 'nav.users' },
        { to: '/admin/audit', label: 'nav.audit' },
        { to: '/admin/security', label: 'nav.security' },
        { to: '/notifications', label: 'nav.notifications' },
        { to: '/settings', label: 'nav.settings' },
    ],
};

export function labelOf(key) {
    const word = key.split('.').pop();
    return word.charAt(0).toUpperCase() + word.slice(1);
}