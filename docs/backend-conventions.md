# Back-end conventions (agree on these before each member builds their part)

These rules keep the four parts of the API consistent with each other and with the front end.
Change this file through a pull request so everyone sees the change.

## 1. Folder structure (`server/src`)

| Folder | What goes in it | File name |
| --- | --- | --- |
| `config/` | `.env` reading and the MongoDB connection | |
| `constants/` | Status words. `statusValues.js` re-exports `src/data/statusValues.js`, so front and back share one list | |
| `models/` | One Mongoose model per collection | `Announcement.js` (singular, PascalCase) |
| `validators/` | express-validator rules for each route | `announcements.validators.js` |
| `controllers/` | The logic for each route | `announcements.controller.js` |
| `routes/` | URL → validators → controller. Register each router once in `routes/index.js` | `announcements.routes.js` |
| `middleware/` | `validate`, `notFound`, `errorHandler` (and later `requireAuth`, `requireRole`) | |
| `utils/` | `ApiError`, the `toJSON` plugin | |

Copy the announcements files as the template for a new resource.

## 2. URLs

- Everything starts with `/api`.
- Plural, kebab-case nouns: `/api/degree-plans`, `/api/annual-reports`, `/api/course-authorizations`.
- `GET /things`, `GET /things/:id`, `POST /things`, `PATCH /things/:id`, `DELETE /things/:id`.
- Filters go in the query string: `GET /api/offerings?term=261&status=published`.
- An action that is not plain editing may get its own route: `POST /api/course-authorizations/:id/decision`.

## 3. Request and response shape

- Field names are camelCase and **the same as the demo data** in `src/data/`, so pages need few changes.
- Every document is sent with `id` (not `_id`). The `toJSON` plugin does this; add it to every model.
- Success: `{ "data": { ... } }`. Lists: `{ "data": [ ... ], "total": 12 }`. Delete: `204` with no body.
- Error: `{ "error": { "message": "...", "details": [{ "field": "title", "message": "Title is required" }] } }`.
- Dates are stored as `Date` and sent as ISO strings (`2026-11-01T10:00:00.000Z`). Use `{ timestamps: true }` for `createdAt` / `updatedAt`.

## 4. Status codes

| Code | When |
| --- | --- |
| 200 | Read or update worked |
| 201 | Created (`POST`) |
| 204 | Deleted |
| 400 | Validation failed, bad id, bad JSON |
| 401 | Not signed in |
| 403 | Signed in but the role is not allowed (dean and chairperson on any change) |
| 404 | Id not found or unknown route |
| 409 | Duplicate (e.g. email already used) |
| 500 | Unexpected server error |

Throw `ApiError.notFound(...)`, `ApiError.forbidden(...)` and so on from controllers. Do not call `res.status(...)` for errors yourself.

## 5. Validation

Validate twice: express-validator rules on the route (clear messages for the user) and the Mongoose schema (`required`, `enum`, `maxlength`) as the last guard. Use `matchedData(req)` in controllers so unknown fields are never saved.

## 6. Data consistency issues found in the front-end demo data (fix before building models)

| # | Problem | Where | Proposed decision |
| --- | --- | --- | --- |
| 1 | `studentId` means two things: the student's **user id** (`u-student-1`) in course authorizations, annual reports and attention items, but the **university number** (`202011111`) in the roster. `coordinatorReports.js` uses both meanings in one function. | `roster.js`, `courseAuthorizations.js`, `annualReports.js`, `attentionItems.js`, `utils/coordinatorReports.js` | `studentId` always means the user id. The university number is always `studentNumber` (as `students.js` already does). Rename it in the roster and import rules. |
| 2 | Program is a label (`'PhD Computer Science'`) in `students.js` but a key (`phd_computer_science`) in `degreePlans.js`. `'MS Software Engineering'` has no key in `PROGRAMS`. | `students.js`, `programRules.js` | Store the key from `PROGRAMS` everywhere and show `programRules[key].name`. Add the missing program or change those students. |
| 3 | Offerings disagree with the course catalog: ICS 553, ICS 571, ICS 610, ICS 535 have different titles or areas; SWE 530, SEC 520, ICS 574 are not in the catalog. | `offerings.js`, `courses.js` | An offering points to a catalog course by `courseCode`. Title, credits and area come from the catalog. Fix the demo data so every offering's code exists. |
| 4 | The same person's name, email, nationality and degree are copied into `users`, `students`, `studentRoster` and `advisors`. | those four files | `User` keeps name, email, role, status and the password **hash**. `StudentProfile` and `AdvisorProfile` keep `userId` plus their own fields. The roster stays separate (students not signed up yet) and links by email. |
| 5 | `offering.instructor` is a free-text name. | `offerings.js` | Optional: `instructorId` pointing to an advisor, so a rename does not break the schedule clash check. |
| 6 | Some dates end in `Z`, some do not. Notifications use `at`, everything else `createdAt`. | several | Mongo `Date` + `timestamps` fixes both. |

## 7. Who builds what (from the Team table in README.md)

| Member | Collections / routes |
| --- | --- |
| 1 Hajar (accounts, admin) | auth (sign in, sign up, activate, reset), users, roster, notifications, audit events, settings |
| 2 Leen (advising) | advisors, students (advising records), annual reports |
| 3 Zainab (planning) | courses, degree plans, plan versions, course authorizations (create) |
| 4 Maha (coordinator) | announcements, resources, imports, attention items, offerings, capacity overrides, course authorizations (decide) |

Auth comes first because every other route needs `requireAuth` and `requireRole`. Agree on it (JWT in an `Authorization` header is the simplest) and on bcrypt for passwords before the rest is merged.
