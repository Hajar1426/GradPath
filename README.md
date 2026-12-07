# GradPath – Graduate Journey and Advising System

SWE363 Group 2 — a full-stack web application (React, Express and MongoDB Atlas) for planning and advising during a graduate student's journey, deployed on Render.

GradPath helps students plan their degree, helps advisors follow their students, and gives the coordinator tools to manage offerings, capacity and announcements. 

## Live site

The deployed app is at **https://gradpath-bnzn.onrender.com**. It runs on Render with the database on MongoDB Atlas. The free plan sleeps when nobody uses it, so the first page can take about a minute to load. Demo accounts are listed under [Demo accounts](#demo-accounts).

## Getting started

You need Node.js (20.19 or newer, or 22.12 or newer) and Git.

```
git clone https://github.com/Hajar1426/GradPath.git
cd GradPath
npm install
npm run dev
```

Open the address that `npm run dev` prints (usually http://localhost:5173).

Other commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app with live reload |
| `npm run build` | Builds the production version into `dist/` |
| `npm run lint` | Checks the code style |

## Back end (Phase 5)

The API lives in `server/`. It uses Node.js, Express 5 and MongoDB (through Mongoose). Team rules for the API are in [`docs/backend-conventions.md`](docs/backend-conventions.md).

### Run it

```
cd server
npm install
cp .env.example .env      # then put your own MongoDB connection string in .env
npm run dev               # restarts on every save

```
Load the demo data into MongoDB. Run both once (each can be run again at any time):

```
npm run seed:users   # the 19 demo accounts (passwords are stored hashed) and the approved student list
npm run seed         # replaces the announcements, resources, import history, availability overrides and course offerings
npm run seed:planning # the demo degree plans, plan versions and course authorization requests (after seed:users)
```

The API runs on http://localhost:5001/api. Check it with http://localhost:5001/api/health, which answers `{"data":{"status":"ok","db":"connected"}}`.

Run the front end at the same time (`npm run dev` in the project root). Vite sends every `/api/...` call to port 5001, so pages call `api.get('/announcements')` from `src/api/client.js`.

### Environment variables (`server/.env`)

| Name | Required | Example | What it is |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/gradpath` | MongoDB Atlas connection string (or `mongodb://127.0.0.1:27017/gradpath` for a local MongoDB) |
| `JWT_SECRET` | Yes | a long random text | Secret used to sign sign-in tokens. Make your own: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | No | `8h` | How long a sign-in token stays valid |
| `PORT` | No | `5001` | Port of the API |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Front-end address allowed by CORS |
| `NODE_ENV` | No | `production` | Set to `production` on the live site. In production the seed script refuses to run and error messages are short. |
| `DEMO_LINKS` | No | `true` | Production only. There is no email service, so with `true` the API still returns the activation and reset codes and the pages show the "Open email (demo)" links. Outside production they are always on. |

`.env` is in `.gitignore`. Never commit it, and never paste the connection string into an AI tool. Each member uses their own Atlas user.

### Deploy it (Render and MongoDB Atlas)

The live site is one Render web service. In production the API also serves the built front end (the `dist/` folder), so the pages and `/api` share one address and no CORS setup is needed.

1. **MongoDB Atlas:** in Network Access, allow `0.0.0.0/0`, because Render's addresses change.
2. **Render:** New → Web Service → connect this repository, branch `development`, runtime Node, free plan.
   - Build command: `npm install --include=dev && npm run build && npm --prefix server install`
   - Start command: `npm --prefix server start`
3. **Environment variables** (typed in Render, never committed): `NODE_ENV=production`, `DEMO_LINKS=true`, `MONGODB_URI`, a new `JWT_SECRET` (not the one used on a laptop) and `CLIENT_ORIGIN` (the address Render gives the service).
4. **Demo data:** run `npm run seed:users` once from `server/` on your own computer with `MONGODB_URI` pointing at the Atlas database. The seed refuses to run when `NODE_ENV=production`. Running it again keeps `hasAccount` for students who already signed up.
5. Every merge into `development` redeploys the site. The free plan sleeps when idle, so the first request after a pause takes about a minute.

### API reference

All responses are JSON. Success: `{ "data": ... }`. Lists also have `"total"`. Error: `{ "error": { "message": "...", "details": [ ... ] } }`.

Status codes: 200 and 201 success, 204 success with no body, 400 invalid input, 401 not signed in, 403 not allowed for your role, 404 not found, 409 conflict.

**Testing with Postman.** Import the collections in `docs/` (Postman: Import, then choose the file). Each request has tests. Start the API, run `npm run seed`, then use **Run collection** to run a whole collection in order. `docs/GradPath.offerings.postman_collection.json` covers the course offerings API, including every error case.

**Signing in.** `POST /api/auth/login` returns a `token`. Send it with every request that needs a signed-in user:

```
Authorization: Bearer <token>
```

Routes marked **Admin**, **Coordinator** and so on answer 403 to every other role. The dean and chairperson are view-only: they can read but cannot create, change or delete anything (except their own password, preferences and notifications).

#### Announcements

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/announcements` | Signed in | query: `status` (draft, published, archived), `audience` (a role) | 200, list newest first |
| GET | `/api/announcements/:id` | Signed in | | 200 |
| POST | `/api/announcements` | Coordinator | `title`*, `body`*, `audience`* (list of roles), `category` (general, deadline, meeting, policy), `status` | 201, `{ data, notified }` |
| PATCH | `/api/announcements/:id` | Coordinator | any of the POST fields | 200, `{ data, notified }` |
| DELETE | `/api/announcements/:id` | Coordinator | | 204 |

`*` required. `publishedAt` is set by the server the first time the status becomes `published`. At that moment the server also sends a notification to every active user in the audience (the `coordinator` audience includes the dean and chairperson; the author is left out) and writes an `announcement_published` audit line. `notified` says how many people got it. Publishing again after an archive does not notify a second time. The dean and chairperson can read but get 403 on changes.

<details>
<summary>Examples</summary>

Create:

```
curl -X POST http://localhost:5001/api/announcements \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"title":"Term 261 offerings published","body":"Add courses to your plan.","audience":["student","advisor"],"category":"general","status":"published"}'
```

```json
{
  "data": {
    "id": "6750f1c2a1b2c3d4e5f60718",
    "title": "Term 261 offerings published",
    "category": "general",
    "body": "Add courses to your plan.",
    "audience": ["student", "advisor"],
    "status": "published",
    "publishedAt": "2026-12-04T09:00:00.000Z",
    "createdAt": "2026-12-04T09:00:00.000Z",
    "updatedAt": "2026-12-04T09:00:00.000Z"
  },
  "notified": 12
}
```

Validation error (400):

```
curl -X POST http://localhost:5001/api/announcements -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" -d '{"title":""}'
```

```json
{
  "error": {
    "message": "Some fields are not valid",
    "details": [
      { "field": "title", "message": "Title is required" },
      { "field": "body", "message": "Body is required" },
      { "field": "audience", "message": "Choose at least one audience" }
    ]
  }
}
```

</details>

#### Course resources

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/resources` | Signed in | query: `status` (draft, published, archived), `type` (guide, template, form, link), `course` (`Common` or a code like `ICS 553`) | 200, list newest first |
| GET | `/api/resources/:id` | Signed in | | 200 |
| POST | `/api/resources` | Coordinator | `title`*, `type`*, `course`*, `url`* (`https://...`, `/resources/...` or `/uploads/...`), `fileName`, `description`, `status` | 201 |
| POST | `/api/resources/upload` | Coordinator | form-data, field `file` (PDF, Word, Excel, PowerPoint or text, up to 5 MB) | 201, `{ url, fileName, size }` |
| PATCH | `/api/resources/:id` | Coordinator | any of the POST fields. Publish with `{"status":"published"}`, archive with `{"status":"archived"}` | 200 |
| DELETE | `/api/resources/:id` | Coordinator | only an archived resource, otherwise 409. Its uploaded file is removed too | 204 |

`*` required. The dean and chairperson can read but get 403 on changes; the role is checked before an upload is read, so a refused upload never saves a file. A new resource starts as `draft`. To attach a file, upload it first, then create or update the resource with the `url` the upload returns.

<details>
<summary>Examples</summary>

Create:

```
curl -X POST http://localhost:5001/api/resources \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"title":"Thesis writing guide","type":"guide","course":"Common","url":"https://www.kfupm.edu.sa","description":"How to structure your thesis."}'
```

```json
{
  "data": {
    "id": "6b130063be4adafe3087a900",
    "title": "Thesis writing guide",
    "type": "guide",
    "course": "Common",
    "url": "https://www.kfupm.edu.sa",
    "fileName": "",
    "description": "How to structure your thesis.",
    "status": "draft",
    "createdAt": "2026-12-04T18:03:15.240Z",
    "updatedAt": "2026-12-04T18:03:15.240Z"
  }
}
```

Invalid fields (400):

```json
{
  "error": {
    "message": "Some fields are not valid",
    "details": [
      { "field": "type", "message": "type must be one of: guide, template, form, link" },
      { "field": "course", "message": "Course must be \"Common\" or a code like \"ICS 553\"" },
      { "field": "url", "message": "Enter a full link starting with https://" }
    ]
  }
}
```

</details>

#### Import history

A record of each Excel import (approved student list or course offerings). The front end reads the file in the browser and sends the counts here. The history cannot be edited or deleted.

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/imports` | Coordinator, dean, chairperson | query: `kind` (students, offerings) | 200, list newest first |
| GET | `/api/imports/:id` | Coordinator, dean, chairperson | | 200 |
| POST | `/api/imports` | Coordinator | `fileName`*, `kind`*, `summary` (`new`, `updated`, `duplicate`, `invalid`: whole numbers, 0 or more), `notInSheet`, `issues` (the rows not saved: `rowNumber`, `status` invalid or duplicate, `problems`) | 201 |

`*` required. The time of the import is `createdAt`. `by` is set by the server to the signed-in coordinator's name. A student-list import writes a `student_list_imported` audit line (an offerings import writes its own in `POST /api/offerings/import`). The Import page saves a line here after every import and reads the history from here.

<details>
<summary>Examples</summary>

Create:

```
curl -X POST http://localhost:5001/api/imports \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"fileName":"approved-students-261.xlsx","kind":"students","summary":{"new":4,"updated":1,"duplicate":0,"invalid":1},"notInSheet":0}'
```

</details>

#### Advisor availability overrides

The history of the coordinator's manual changes to an advisor's availability (for example, unavailable during sabbatical leave). Each change adds a line; the history cannot be edited or deleted. To undo an override, add a `removed` line.

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/capacity-overrides` | Signed in | query: `advisorId` | 200, list newest first |
| POST | `/api/capacity-overrides` | Coordinator | `advisorId`*, `action`* (set, removed), `value` (available, limited, unavailable; required for `set`), `reason` (required for `set`) | 201 |

`*` required. The time of the change is `createdAt`. `by` is set by the server to the signed-in coordinator's name, and each line is written to the audit log (`availability_override_set`, `availability_override_removed`). An advisor's current override is their latest line (`src/utils/overrides.js`): the app applies it to the advisor list when it opens, so the CCM Faculty page, the reports and the student advisor directory show the same thing.

<details>
<summary>Examples</summary>

Set an override:

```
curl -X POST http://localhost:5001/api/capacity-overrides \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"advisorId":"adv-4","action":"set","value":"unavailable","reason":"On sabbatical leave for Term 261."}'
```

Missing reason (400):

```json
{
  "error": {
    "message": "Some fields are not valid",
    "details": [{ "field": "reason", "message": "Write a reason for the override" }]
  }
}
```

</details>

#### Course offerings

The sections the coordinator opens each term. Students only see `published` ones. `title` and `area` are copied from the course catalog (`/api/courses`) on every create, update and import, so they always match the course; a code that is not in the catalog is refused (400). A course outside Areas A–D has `area: null`.

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/offerings` | Signed in | query: `term` (`261`), `status` (draft, published, archived), `area` (A, B, C, D), `courseCode` (`ICS 553`), `search` (course code, title or instructor) | 200, newest term first, then by course and section |
| GET | `/api/offerings/:id` | Signed in | | 200 |
| POST | `/api/offerings` | Coordinator | `courseCode`* (`ICS 553`, must be in the catalog), `term`* (3 digits), `section` (default `01`), `instructor`, `days` (`Sun Tue`; Sun to Thu), `time` (`08:00-09:15`), `seats` (0 to 200), `status` | 201 |
| POST | `/api/offerings/import` | Coordinator | `rows`* (1 to 500), each with the POST fields except `status`; every code must be in the catalog | 200, `{ added, updated }` |
| PATCH | `/api/offerings/:id` | Coordinator | any of the POST fields. Publish with `{"status":"published"}`, archive with `{"status":"archived"}`, restore with `{"status":"draft"}` | 200 |
| DELETE | `/api/offerings/:id` | Coordinator | only an archived offering, otherwise 409 | 204 |

`*` required. A new offering starts as `draft`. The same `courseCode` + `term` + `section` can exist only once (409). `days` and `time` are set together or left empty together. The server tidies the input: `ics553` is saved as `ICS 553`, section `1` as `01`, and `Tue Sun` as `Sun Tue`. `publishedAt` is set the first time the status becomes `published`. An import matches rows by course + term + section: new rows become drafts, existing offerings get the new values and keep their status, and a row repeated in the file is refused (400). Every change is written to the audit log (`offering_created`, `offering_updated`, `offering_published`, `offering_archived`, `offering_deleted`, `offerings_imported`). The dean and chairperson can read but get 403 on changes.

<details>
<summary>Examples</summary>

List the published offerings of term 261:

```
curl "http://localhost:5001/api/offerings?term=261&status=published" -H "Authorization: Bearer <token>"
```

Create:

```
curl -X POST http://localhost:5001/api/offerings \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"courseCode":"ics 557","term":"271","section":"1","instructor":"Dr. Yahya Osais","days":"Tue Sun","time":"11:00-12:15","seats":25}'
```

```json
{
  "data": {
    "id": "6752a0d4c1b2c3d4e5f60a11",
    "courseCode": "ICS 557",
    "title": "Advanced Machine Learning",
    "area": "A",
    "term": "271",
    "section": "01",
    "instructor": "Dr. Yahya Osais",
    "days": "Sun Tue",
    "time": "11:00-12:15",
    "seats": 25,
    "status": "draft",
    "publishedAt": null,
    "createdAt": "2026-12-05T04:00:00.000Z",
    "updatedAt": "2026-12-05T04:00:00.000Z"
  }
}
```

Invalid fields (400):

```json
{
  "error": {
    "message": "Some fields are not valid",
    "details": [
      { "field": "courseCode", "message": "Enter a course code like ICS 553" },
      { "field": "term", "message": "Enter a 3-digit term, like 261" },
      { "field": "seats", "message": "Enter a whole number of seats from 0 to 200" },
      { "field": "time", "message": "Time should look like 08:00-09:15, and the end must be after the start" }
    ]
  }
}
```

Import two rows from a sheet:

```
curl -X POST http://localhost:5001/api/offerings/import \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"rows":[{"courseCode":"ICS 553","term":"262","section":"01","days":"Sun Tue","time":"08:00-09:15","seats":30},{"courseCode":"SWE 536","term":"262"}]}'
```

```json
{ "data": { "added": 2, "updated": 0 } }
```

A code that is not in the catalog (400):

```json
{ "error": { "message": "Some fields are not valid", "details": [{ "field": "courseCode", "message": "ICS 999 is not in the course catalog" }] } }
```

Same course, term and section again (409):

```json
{ "error": { "message": "Already exists: courseCode, term, section" } }
```

Deleting an offering that is not archived (409):

```json
{ "error": { "message": "Archive the offering before deleting it" } }
```

</details>

#### Course authorization requests

A student asks to be authorized for a course (for example a full section or a course from another area); the coordinator approves or rejects it. A decision only records approval or rejection: it never registers the student or changes a seat, and the student still registers in the university portal.

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/course-authorizations` | Student | `courseCode`* (in the catalog), `term`* (3 digits), `reason`* (10 to 500 characters) | 201, a `pending` request |
| GET | `/api/course-authorizations/mine` | Student | | 200, own requests, newest first |
| GET | `/api/course-authorizations` | Coordinator, dean, chairperson | query: `status` (pending, approved, rejected) | 200, newest first, with the student's `name` and `email` |
| PATCH | `/api/course-authorizations/:id/decision` | Coordinator | `decision`* (approved, rejected), `note` (required to reject, 500 max) | 200 |

`*` required. A student can have only one pending request for the same course and term (409). A request is decided once: deciding it again gives 409. The server sets `decidedAt` and `decidedBy` (the signed-in coordinator), sends the student a notification, and writes an `authorization_approved` or `authorization_rejected` audit line. The coordinator pages do not use these routes: course authorizations are requested and decided in the university portal.

<details>
<summary>Examples</summary>

Reject a request:

```
curl -X PATCH http://localhost:5001/api/course-authorizations/<id>/decision \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"decision":"rejected","note":"The section is full this term."}'
```

Rejecting without a note (400):

```json
{ "error": { "message": "Some fields are not valid", "details": [{ "field": "note", "message": "Write a reason for the rejection" }] } }
```

Deciding the same request again (409):

```json
{ "error": { "message": "This request was already rejected" } }
```

</details>

#### Authentication

| Method | Route | Who | Body | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | Anyone | `email`*, `password`* | 200, `{ token, user }` |
| GET | `/api/auth/me` | Signed in | | 200, the current user |
| POST | `/api/auth/logout` | Signed in | | 204 (writes the `sign_out` audit line) |
| POST | `/api/auth/sign-up` | Anyone | `email`*, `password`* (8+ characters), `confirm`* | 201, creates a **pending** student account |
| GET | `/api/auth/activate/:code` | Anyone | | 200, `{ name, email }` for the activation page |
| POST | `/api/auth/activate/:code` | Anyone | | 200, the account becomes active (the link works once) |
| POST | `/api/auth/forgot-password` | Anyone | `email`* | 200, always the same answer |
| GET | `/api/auth/reset-password/:code` | Anyone | | 200 if the link is still valid |
| POST | `/api/auth/reset-password/:code` | Anyone | `password`*, `confirm`* | 200 (the link works once and expires after 60 minutes) |
| POST | `/api/auth/change-password` | Signed in | `current`*, `next`*, `confirm`* | 200 |
| PATCH | `/api/auth/me/preferences` | Signed in | `emailUpdates`, `announcements` (true or false) | 200 |

`*` required. Sign-up works only for an email on the approved student list. Passwords are stored as bcrypt hashes. No real email is sent in this prototype: outside production, sign-up, forgot-password, resend-activation and send-reset-link also return `activationCode` or `resetCode` so the "Open email (demo)" buttons keep working. In production those fields are never sent.

<details>
<summary>Examples</summary>

Sign in:

```
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kfupm.edu.sa","password":"demo1234"}'
```

```json
{
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "id": "6b134ba3...", "name": "System Admin", "email": "admin@kfupm.edu.sa", "role": "admin", "status": "active" }
  }
}
```

Who am I:

```
curl http://localhost:5001/api/auth/me -H "Authorization: Bearer <token>"
```

Wrong password (401):

```json
{ "error": { "message": "Email or password is not correct." } }
```

</details>

#### Users (Admin)

| Method | Route | Body / query | Success |
| --- | --- | --- | --- |
| GET | `/api/users` | query: `search` (name or email), `role`, `status` (active, pending, disabled), `page`, `limit` | 200, list with `total` |
| POST | `/api/users` | `role`*, `email`*, `password`* (temporary), `name` (required unless the role is `student`) | 201, a **pending** account |
| PATCH | `/api/users/:id` | `role` or `status` (`active` or `disabled`) | 200 |
| POST | `/api/users/:id/resend-activation` | | 200 (pending accounts only) |
| POST | `/api/users/:id/send-reset-link` | | 200 (active accounts only) |

A student must be on the approved list, and the name comes from the list. An admin cannot change their own role or disable their own account, so at least one active admin always remains. A pending account becomes active only when the person opens their activation link. Accounts are disabled, not deleted.

<details>
<summary>Examples</summary>

Disable an account:

```
curl -X PATCH http://localhost:5001/api/users/<id> \
  -H "Content-Type: application/json" -H "Authorization: Bearer <admin token>" \
  -d '{"status":"disabled"}'
```

A student trying the same route (403):

```json
{ "error": { "message": "You do not have permission to do this" } }
```

</details>

#### Audit events (Admin)

| Method | Route | Body / query | Success |
| --- | --- | --- | --- |
| GET | `/api/audit-events` | query: `action` (for example `role_changed`), `search` (name or email of the account), `page`, `limit` | 200, newest first, with `total` |

Each event has `action`, `detail`, `createdAt`, `user` (`name`, `email`) and `actor` (`name`). The server writes them itself: `sign_in`, `sign_out`, `account_created`, `account_activated`, `account_disabled`, `account_enabled`, `activation_resent`, `access_reset_sent`, `role_changed`, `password_reset`, `password_changed`, `security_settings_changed`, `roster_imported`, `roster_entry_removed`. Other members can add their own lines with `recordAudit({ user, actor, action, detail })` from `server/src/utils/audit.js`.

#### Notifications (own notifications only)

| Method | Route | Body / query | Success |
| --- | --- | --- | --- |
| GET | `/api/notifications` | query: `unread=true` | 200, `{ data, total, unread }`, newest first |
| PATCH | `/api/notifications/:id/read` | | 200 (404 for someone else's notification) |
| POST | `/api/notifications/read-all` | | 204 |

The API creates a notification for the person it concerns when their role changes or their password is reset, and for **every active administrator** when a student signs up ("New account created") or activates ("Account activated"). Those two link to `/admin/users?highlight=<email>`, which opens User accounts with that one account on screen. Other controllers can send one with `notify({ user, title, body, link })` or `notifyAdmins({ title, body, link })` from `server/src/utils/audit.js`.

Create one from any controller with `notify({ user, title, body, link })` from `server/src/utils/audit.js`.

#### Settings

| Method | Route | Who | Body | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/settings/security` | Signed in | | 200, `{ sessionTimeoutMinutes }` (30 until the admin saves a value) |
| PATCH | `/api/settings/security` | Admin | `sessionTimeoutMinutes`* (1 to 120) | 200 (writes a `security_settings_changed` audit line) |

#### Approved student list (roster)

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/roster` | Admin, coordinator, dean, chairperson | query: `search`, `degree` (phd, ms), `hasAccount`, `flagged`, `page`, `limit` | 200, list with `total` |
| POST | `/api/roster/import` | Coordinator | `rows`* (1 to 2000): `name`*, `email`*, `degree`*, `studentNumber`, `nationality`, `studyLoad` | 200, `{ added, updated, notInSheet }` |
| PATCH | `/api/roster/:id` | Coordinator | any of `name`, `degree`, `studentNumber`, `nationality`, `studyLoadOverride` | 200 |
| DELETE | `/api/roster/:id` | Coordinator | | 204 (409 if the student already has an account) |

An import adds new students and updates the ones already listed. It never resets `hasAccount`, and it never deletes anyone: students missing from the sheet are only flagged (`notInLatestSheet`). The email never changes.

<details>
<summary>Examples</summary>

```
curl -X POST http://localhost:5001/api/roster/import \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"rows":[{"name":"Test Student","email":"test.student@kfupm.edu.sa","degree":"ms"}]}'
```

```json
{ "data": { "added": 1, "updated": 0, "notInSheet": 13 } }
```

</details>

#### Protecting a route (for the other members)

Import the guards from `server/src/middleware/auth.js`:

```js
import { requireAuth, requireRole, blockViewOnlyChanges } from '../middleware/auth.js';

router.use(requireAuth, blockViewOnlyChanges);                  // signed in; dean and chairperson stay view-only
router.post('/', requireRole('coordinator'), validate, create); // only these roles
```

`requireAuth` puts the signed-in user in `req.user`.

## Demo accounts

All demo accounts use the password **demo1234**.

| Role | Email | What it sees |
| --- | --- | --- |
| Student | student@kfupm.edu.sa | Student pages (Sara Alharbi, PhD, local, part-time) |
| Advisor | advisor@kfupm.edu.sa | Advisor pages |
| Coordinator | coordinator@kfupm.edu.sa | Coordinator pages |
| Dean | dean@kfupm.edu.sa | Coordinator pages, **view only** |
| Chairperson | chairperson@kfupm.edu.sa | Coordinator pages, **view only** |
| Admin | admin@kfupm.edu.sa | User accounts, audit log, security settings |

### Trying the sign-up flow

Students can create their own account, but only if their email is on the **approved student list** (in the real system this list comes from the coordinator's Excel upload). The other demo students already have accounts. This one has not signed up yet:

| Email | Degree | Nationality | Study load |
| --- | --- | --- | --- |
| li.wei@kfupm.edu.sa | MS | China | Full-time |

1. Open **Sign up**, type `li.wei@kfupm.edu.sa` and a password of at least 8 characters. An email that is not on the list, such as `nobody@kfupm.edu.sa`, is refused.
2. Sign-up creates a **pending** account. Click **Open activation email (demo)** and then **Activate** (in the real system the student opens the link from their email).
3. Sign in with the new password. No administrator approval is needed.
4. Sign in as `admin@kfupm.edu.sa`: Notifications shows "New account created" and "Account activated" for the student, and Audit shows `Account created` and `Account activated`.

With the API running, the same flow is `POST /api/auth/sign-up`, then `POST /api/auth/activate/<code>`. Advisors, coordinators, deans, chairpersons and admins are created by an administrator (Users → Add user).

## What is real and what is simulated

Accounts, the approved student list, the audit log, notifications, the security setting, announcements, resources, the course catalog, course offerings, degree plans (with their versions and advisor decisions), advisor profiles (including their advisee slots), advising records and the availability override history are stored in the MongoDB database through the API. Some parts are simulated on purpose or are not connected yet:

- **A few coordinator parts still save in the browser.** The students added by the approved-student-list import, and the student counts on the coordinator's Home Page and Statistics, use the browser's local storage (`gradpath:data`). Use **Settings → Reset demo data** to start them again.
- **No real emails.** Activation, password reset and notification emails are shown on screen as "Open … (demo)" links, because the project has no email service (`DEMO_LINKS=true` on the live site). This means anyone who knows an account's email can reset its password, so a real deployment must switch it off and send the links by email.
- **Passwords are hashed.** The API stores only bcrypt hashes and sends a signed token (JWT) with each request.
- **Sign-in is simulated.** The real system is expected to use the university's single sign-on (SSO). The prototype uses email and password.
- **One kind of notification stays local.** The advisor's notification after an availability override is saved in the browser; every other notification comes from the database.
- **Planning only, no registration.** GradPath never registers anyone for a course. Students use *Add to Plan*, and *Continue in University Portal* sends them to the university's portal, which stays the official place to register and to request and decide course authorizations.
- **Advisor requests are out of scope.** A student contacts an advisor with the *Email advisor* button, which opens their email app.

## Known limitations

| Limitation | Why | What a real system would do |
| --- | --- | --- |
| Activation and reset links are shown on the page (`DEMO_LINKS=true`). Anyone who knows an account's email can reset its password. | The project has no email service, and free Render services cannot send email over SMTP. | Send the links by email and turn `DEMO_LINKS` off. |
| The approved-student-list import saves the students in the browser, and the coordinator's Home Page and Statistics count students from the browser's saved data. | `POST /api/roster/import` exists but the import page does not call it yet. | Send the confirmed rows to `POST /api/roster/import` and read the counts from `GET /api/roster`. |
| The advisor's notification after an availability override is saved in the browser. | The override history stores the advisor's demo id, which the server cannot link to an account. | Store the advisor's database id in the override and call `notify()` on the server. |
| On the coordinator's Approved students page, only the list and the "Signed up" status come from the database (`GET /api/roster`). Advisors and study plans still come from browser data, and the Import page and the coordinator dashboard counts still use browser data. | The other coordinator pages are not connected to the API yet. | Connect them all to the API. |
| The first page after a pause takes about a minute. | The free Render plan sleeps when idle. | Use a paid plan. |
| Sign-in uses email and password. | Single sign-on needs university systems. | Use KFUPM SSO. |
| The API returns every degree plan to every advisor; the plan review page shows only the advisor's own advisees. | Which advisor each student has is not checked by `GET /api/degree-plans` yet. | Filter the plan list and the decision route by the advisor's students on the server. |
| Program rules (core courses, electives, credits) are checked in the browser before a plan is submitted; the API checks only course codes, terms and duplicates. | The rules are in `src/utils/validateProgramRequirements.js`, which the server does not use yet. | Run the same rules on the server before accepting a submission. |

## Rules built into the prototype

- **Roles:** student, advisor, coordinator, dean, chairperson and admin. Each role only sees its own pages.
- **View-only roles:** the dean and chairperson see everything the coordinator sees but cannot change anything. Pages use the `useReadOnly` hook and the `EditOnly` component, and the data store blocks changes as a backup.
- **Study load:** local students are part-time (plan at least 1 course per semester) and international students are full-time (plan at least 3). The rules are in `src/utils/studyRules.js`, and `useStudentInfo()` gives any page a student's degree and load.
- **Session timeout:** users are signed out after the number of idle minutes the admin sets in Security settings (30 by default).
- **Audit log:** account changes (created, activated, disabled, role changed, password reset and more) are recorded for the admin.

## How the code is organised
```
src/
├── assets/                          Images
├── components/
│   ├── advising/                    Advisor profile pieces (TagInput)
│   ├── common/                      Shared controls
│   │   ├── Alert.jsx
│   │   ├── BackLink.jsx
│   │   ├── Button.jsx
│   │   ├── ConfirmationDialog.jsx
│   │   ├── DataTable.jsx
│   │   ├── EditOnly.jsx             Hides edit actions for view-only roles
│   │   ├── EmptyState.jsx
│   │   ├── ErrorState.jsx
│   │   ├── Input.jsx
│   │   ├── LoadingState.jsx
│   │   ├── Modal.jsx
│   │   ├── Pagination.jsx
│   │   ├── ReadOnlyBanner.jsx
│   │   ├── SearchBar.jsx
│   │   ├── Select.jsx
│   │   ├── StatusBadge.jsx
│   │   ├── Tabs.jsx
│   │   ├── Textarea.jsx
│   │   └── Toast.jsx
│   ├── coordinator/                 Coordinator-only pieces (dialogs, charts, import tables,
│   │                                availability badge, weekly schedule, stat cards, ...)
│   ├── layout/                      App frame
│   │   ├── AppLayout.jsx
│   │   ├── NavIcon.jsx
│   │   ├── PageHeader.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── Sidebar.jsx
│   └── planning/                    Degree plan builder pieces
│       ├── CoursePicker.jsx
│       ├── PlanBoard.jsx
│       ├── PlanChecklist.jsx
│       ├── PlannedCourseCard.jsx
│       └── TermColumn.jsx
├── context/                         Providers
│   ├── AuthContext.jsx
│   ├── contexts.js
│   ├── DataContext.jsx
│   └── ToastContext.jsx
├── data/                            Demo data and the agreed status values
│   ├── academicCalendar.js
│   ├── advisors.js
│   ├── announcements.js
│   ├── annualReports.js
│   ├── attentionItems.js
│   ├── capacityOverrides.js
│   ├── courseAuthorizations.js
│   ├── courses.js
│   ├── degreePlans.js
│   ├── imports.js
│   ├── index.js
│   ├── notifications.js
│   ├── offerings.js
│   ├── programRules.js
│   ├── resources.js
│   ├── roster.js                    Approved student list
│   ├── statusValues.js
│   ├── students.js
│   └── users.js
├── hooks/
│   ├── useAnnouncementCount.js
│   ├── useAuth.js
│   ├── useData.js
│   ├── useNotifications.js
│   ├── useReadOnly.js
│   ├── useSecuritySettings.js
│   ├── useSessionTimeout.js
│   ├── useStudentInfo.js
│   └── useToast.js
├── pages/
│   ├── admin/                       System Administrator
│   │   ├── AddUserPage.jsx
│   │   ├── AdminDashboardPage.jsx
│   │   ├── AuditLogPage.jsx
│   │   ├── SecuritySettingsPage.jsx
│   │   └── UserAccountsPage.jsx
│   ├── advisor/
│   │   ├── AdvisorAlertsPage.jsx
│   │   ├── AdvisorEditProfilePage.jsx
│   │   ├── AdvisorHomePage.jsx
│   │   ├── AdvisorReportReviewPage.jsx
│   │   ├── AdvisorReportsPage.jsx
│   │   ├── AdvisorStudentDetailPage.jsx
│   │   └── MyStudentsPage.jsx
│   ├── common/                      Pages for everyone
│   │   ├── ActivatePage.jsx
│   │   ├── AnnouncementsPage.jsx
│   │   ├── ForbiddenPage.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── LandingPage.jsx
│   │   ├── NotFoundPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   ├── PlaceholderPage.jsx
│   │   ├── ResetPasswordPage.jsx
│   │   ├── SettingsPage.jsx
│   │   ├── SignInPage.jsx
│   │   └── SignUpPage.jsx
│   ├── coordinator/
│   │   ├── AdvisorCapacityPage.jsx
│   │   ├── announcementActions.js
│   │   ├── AnnouncementEditorPage.jsx
│   │   ├── AnnouncementsManagePage.jsx
│   │   ├── CoordinatorDashboardPage.jsx
│   │   ├── CoursesSchedulePage.jsx
│   │   ├── ImportResultPage.jsx
│   │   ├── OfferingEditorPage.jsx
│   │   ├── OfferingsPanel.jsx
│   │   ├── RecordImportPage.jsx
│   │   ├── RequestsPanel.jsx
│   │   ├── ResourcesManagePage.jsx
│   │   ├── StatisticsPage.jsx
│   │   └── StudentListPage.jsx
│   └── student/
│       ├── AdvisorDirectoryPage.jsx
│       ├── AdvisorProfilePage.jsx
│       ├── CourseResourcesPage.jsx
│       └── DegreePlanBuilderPage.jsx
├── styles/                          CSS, imported from index.css
│   ├── advisor.css
│   ├── controls.css
│   ├── coordinator.css
│   ├── landing.css
│   ├── layout.css
│   ├── notifications.css
│   ├── planning.css
│   ├── settings.css
│   └── variables.css
├── utils/                           Small helpers
│   ├── activation.js
│   ├── advisorHelpers.js
│   ├── auditLabels.js
│   ├── checkConflicts.js
│   ├── checkPrerequisites.js
│   ├── computeAvailability.js
│   ├── coordinatorHelpers.js
│   ├── coordinatorReports.js
│   ├── downloadCsv.js
│   ├── downloadXlsx.js
│   ├── emailRules.js
│   ├── formatDate.js
│   ├── importRules.js
│   ├── matchesSearch.js
│   ├── offeringWarnings.js
│   ├── parseXlsx.js
│   ├── resourceFiles.js
│   ├── roles.js                     Roles and sidebar links
│   ├── schedule.js
│   ├── storage.js
│   ├── studyRules.js
│   ├── validatePlan.js
│   └── validateProgramRequirements.js
├── App.jsx                          Providers and routes
├── index.css                        Imports every CSS file
├── main.jsx                         Starts the app
└── routes.jsx                       All routes and the page registry
```
### Adding a page

1. Create the page in the folder for your role, for example `src/pages/student/PlanPage.jsx`.
2. If it is in the sidebar, its path is already listed for your role in `src/utils/roles.js`. Register the page in the `PAGES` map in `src/routes.jsx`: `'/student/plan': PlanPage`.
3. If it is a details page that is not in the sidebar, add it to `EXTRA_ROUTES` instead.
4. Use the shared controls in `components/common`, and agree status words through `src/data/statusValues.js`.

New data collections are added in `src/data/index.js`. Read and write them with `useData()`.

## Working together

- Work on a **feature branch** created from `development`, for example `feature/plan-builder`.
- Open a **pull request into `development`**. One teammate must approve it before it is merged.
- `main` only receives tested work from `development`.
- Keep pull requests small and describe what changed and how to test it.

## Coordinator portal (Member 4)

Sign in as **coordinator@kfupm.edu.sa** to make changes. Sign in as **dean@kfupm.edu.sa** or **chairperson@kfupm.edu.sa** to see the same pages in view-only mode: every button that changes something is hidden. The pages follow the coordinator screens in the team's Figma file.

### Pages

| Sidebar link | Route | What the coordinator can do |
| --- | --- | --- |
| Home Page | `/coordinator` | Summary cards, quick actions, students needing attention (with *Email student*), latest announcements, Excel downloads and key dates. Each card shows its own error if its data cannot load (try `/coordinator?demoError=advisor`). |
| Statistics | `/coordinator/statistics` | Filter by term, program and study load. Charts for students by program, GradPath sign-up rate and advisor load. Attention table, exception report and *Export Report* (.xlsx). |
| Courses & Schedule | `/coordinator/offerings` | Two tabs. **Offerings**: create, edit, save as draft, publish, archive and restore, with warnings (0 seats, missing times, instructor clash, duplicates). **Schedule** (`?tab=schedule`): weekly timetable coloured by course area, with a warning for time clashes. *Export Schedule* (.xlsx). |
| | `/coordinator/offerings/:id` | Offering editor (`/coordinator/offerings/new` for a new one). |
| CCM Faculty | `/coordinator/capacity` | Advisor cards with advisee slots. *Edit slots* sets each advisor's capacity. *Read More* shows details, where the coordinator can override availability with a reason or remove the override. All overrides are kept in the override history. |
| Students | `/coordinator/students` | The approved student list. Search, and filter by degree, study load, account, advisor and "not in latest sheet". Download as CSV. |
| Import | `/coordinator/import` | Import the approved student list or the course offerings from Excel: choose the kind, upload, check the preview (new, updated, duplicate, invalid), confirm. Import history and a result page (`/coordinator/import/result`). |
| Course Resources | `/coordinator/resources` | Upload a file or add a link, then publish or archive. Students see published resources at `/student/resources`. |
| Announcements | `/coordinator/announcements` | Write an announcement with a category (General, Deadline, Meeting, Policy) and an audience, preview it, publish (the audience gets a notification) or archive. Every role reads its own announcements at `/announcements`. |

### Rules

- **Advisor capacity.** Each advisor has their own number of advisee slots (`capacity` in the Advisor model, 5 if missing, 20 at most). Only the coordinator can change it, and never below the advisor's current number of advisees.
- **Availability** is worked out in `src/utils/computeAvailability.js` from the share of slots used: under 75% is **Available**, 75% or more is **Limited**, and 100% is **Unavailable**. A coordinator override always wins until it is removed. The student advisor directory (Member 2) uses the same function, so both sides always show the same result.
- **Student import.** Rows are matched by email. A re-upload never resets whether a student has an account, and students missing from a new sheet are flagged, not deleted.
- **Course authorizations** are requested and decided in the university portal, not in GradPath, so the coordinator pages have no authorization requests.
- **Needs attention** (Home Page and Statistics) lists one row per reason: no advisor, and for students who signed up, four plan checks in `src/utils/progressRules.js` on their degree plan from `GET /api/degree-plans` (the demo plans in the browser are used if the server cannot be reached):
  - **No degree plan.**
  - **Behind plan:** fewer courses done (the plan's historical terms) than *terms so far × minimum load* (1 course part-time, 3 full-time), never more than the program needs (coursework credits ÷ 3, so 8 courses for MS CS). Terms so far counts Fall and Spring from the student's start term up to the current term; summer is not counted.
  - **Load below minimum:** fewer courses planned for the current term than the minimum load (not checked in summer or once all courses are done).
  - **Area rules not met:** the plan holds all the courses the program needs but breaks a major-area or breadth rule (MS CS: 2 electives from the major area, 1 general elective outside Areas A and B, 1 from Area C or D; PhD: 3 major-area courses and breadth across two other areas). It uses `validateProgramRequirements()`, the same check the student sees in the plan builder. An unfinished plan is not flagged, because a missing area course may simply not be chosen yet.

  The current term comes from today's date (Aug–Dec `xx1`, Jan–May `xx2`, Jun–Jul `xx3`). *Behind plan* is approximate on purpose: it counts courses only, not failed courses or transferred credit.

### Try it

1. **Capacity:** open *CCM Faculty*. Dr. Huda Alsaleh has 4 advisees. Click *Edit slots* and change her capacity to 7: she turns from Limited to **Available** (4/7). Try 3: it is refused because she already has 4 advisees.
2. **Override:** click *Read More* on Dr. Yahya Osais, set *Unavailable* with a reason, then remove it. Both steps appear in the override history.
3. **Import:** open *Import*, keep *Approved student list*, download the sample file from the link on the page and upload it. The preview shows new, updated, duplicate and invalid rows. Confirm, then open *Students* to see the result. The offerings sample works the same way.
4. **Announcement:** publish one for students. Sign in as the student: the sidebar shows a number, which clears when *Announcements* is opened.
5. **View only:** sign in as the dean and open every coordinator page. Nothing can be changed.

### What is simulated or not connected yet

Saved on the server: offerings (and the offerings Excel import), announcements and their notifications, each advisor's advisee slots, course resources and their files (up to 5 MB, in `server/uploads/`), the import history and the availability override history. The parts below still run in the browser:

- **Excel files** are read in the browser with the `xlsx` package; only the checked rows are sent to the server.
- **CCM Faculty is connected.** The advisors and their advisees are loaded from `GET /api/advisors` and `GET /api/students` (seeded by `npm run seed:advising`). *Edit slots* saves with `PATCH /api/advisors/:id`: the server refuses a number below the advisor's current advisees or above 20, writes the `advisor_capacity_updated` audit line and notifies the advisor. The override history is on the server too.
- **Approved student list import:** the history line is saved on the server, but the students themselves are still saved in the browser until the roster import page uses `POST /api/roster/import` (Member 1).
- **Advisor notifications** after an availability override are saved in the browser, because the override history stores the advisor's demo id. The notification after a slot change comes from the server.
- **"Behind plan"** in Needs attention is approximate: it counts courses, not failed courses or transferred credit.
- **The term key dates** on the Home Page are a fixed list in `CoordinatorDashboardPage.jsx`.

## Administrator portal and shared interface (Member 1)

Sign in as **admin@kfupm.edu.sa**. The sidebar of every role is built from the same layout, so the user name sits under the logo, the links have icons, **Sign out** is right under the last link, and **Notifications** and **Announcements** show a number when there is something new.

### Pages

| Sidebar link | Route | What the administrator can do |
| --- | --- | --- |
| Dashboard | `/admin` | Counts of all, active, pending and disabled accounts (each count opens Users with that filter), how many approved students have an account, and the latest audit events. |
| Users | `/admin/users` | Search and filter accounts by role and status. For each account: change role, disable or enable, send a password reset link, and resend the activation email. A "What each role can do" list helps choose the right role. |
| (Add user) | `/admin/users/new` | Create an account. Choose the role first. A student must be on the approved student list and their name comes from it. |
| Audit | `/admin/audit` | Who did what, to whom and when, in plain words. An event with no account (for example a deleted account) shows "Whole system". |
| Security | `/admin/security` | Set the idle session timeout (a whole number of minutes from 1 to 120). It is enforced for every signed-in user. |
| Notifications, Settings | `/notifications`, `/settings` | Shared by every role. Notifications shows what the API and the other pages created, and the administrator gets one when a student signs up or activates (it opens that account in Users). Settings shows name, email and role as read-only, and lets the user change their password and notification preferences. Both are saved in the database. |

### Rules

- Students create their own account only if their email is on the approved list (**Trying the sign-up flow** above). All other roles are created by the administrator.
- Sign in, sign up and forgot password all require an email ending in `@kfupm.edu.sa`.
- Disabled accounts cannot sign in. Their records and history are kept.
- Changes to accounts and security settings are written to the audit log (`addAuditEvent`, readable names in `src/utils/auditLabels.js`).

### Try it

- **Add user:** Users → Add user. Choose a role such as Advisor, type a name and a new `@kfupm.edu.sa` email, and give a temporary password. The new account is pending until it is activated.
- **Reset link:** in Users, choose Send reset link, open the demo link, and set a new password.
- **Timeout:** in Security, set 1 minute, stay idle, and the next action returns to Sign in with a notice.
- **Audit:** do any of the actions above and open Audit.

### What is simulated in this part

- Activation and reset emails are shown on screen as demo links (see **Known limitations**).
- Accounts, passwords (stored as bcrypt hashes), the audit log, notifications and the security setting are in the MongoDB database, so every browser sees the same data.
- Other pages still keep their own copy in the browser. Use **Settings → Reset demo data** to start those again.

#### Advisors (Member 2)

**Demo data:** `npm run seed:advising` in `server/` (after `npm run seed:users`) loads the 6 demo advisors and the 11 demo advising records. It replaces both collections and links them to the demo accounts by email. The front end loads both lists when someone signs in (`src/hooks/useServerAdvising.js`); advisors keep their demo ids (`adv-1`, ...) in the browser so the coordinator's override history still matches.

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/advisors` | Signed in | query: `department` (e.g. ICS) | 200, list sorted by name. Each advisor has `assignedCount` (how many students they have) |
| GET | `/api/advisors/me` | Advisor | | 200, the signed-in advisor's own profile (404 if no profile is linked to the account) |
| GET | `/api/advisors/:id` | Signed in | | 200, with `assignedCount` |
| POST | `/api/advisors` | Coordinator, admin | `name`*, `email`* (@kfupm.edu.sa), `department`*, `title`, `degree`, `office`, `officeHours`, `bio`, `researchAreas` (list), `courses` (list), `capacity` (0 to 20, default 5), `userId` (the advisor's account, or null) | 201 |
| PATCH | `/api/advisors/:id` | Coordinator, admin, or the advisor on their own profile | any of the POST fields | 200 |
| DELETE | `/api/advisors/:id` | Coordinator, admin | | 204 |

`*` required. An email can only be used once (409). An advisor can edit only their own profile (403 on anyone else's), and the server ignores `email`, `capacity` and `userId` when an advisor sends them, because the coordinator manages those. `coordinatorOverride` is never accepted here: only the coordinator's availability override sets it. Availability itself is not stored; the front end works it out from `capacity` and the number of students assigned.

#### Students: advising records (Member 2)

| Method | Route | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/students` | Advisor, coordinator, admin, dean, chairperson | query: `advisorId` | 200, list sorted by name. An advisor always gets only their own students |
| GET | `/api/students/me` | Student | | 200, the signed-in student's own record (404 if there is none yet) |
| GET | `/api/students/:id` | Advisor, coordinator, admin, dean, chairperson | | 200. Another advisor's student answers 404 |
| POST | `/api/students` | Coordinator, admin | `userId`*, `name`*, `email`*, `studentNumber`* (9 digits), `program`* (ms_computer_science, phd_computer_science, ms_security), `degree`* (ms, phd), `startTerm`* (3 digits, e.g. 251), `advisorId` (or null), `nationality` | 201 |
| PATCH | `/api/students/:id` | Coordinator, admin | any of the POST fields. Send `"advisorId": null` to unassign the advisor | 200 |
| DELETE | `/api/students/:id` | Coordinator, admin | | 204 |

`*` required. One record per account, email and student number (409 on a duplicate). An `advisorId` that does not exist answers 400. Students never see the list or other students' records.

<details>
<summary>Examples</summary>

Create an advisor:

```
curl -X POST http://localhost:5001/api/advisors \
  -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"name":"Dr. Yahya Osais","email":"advisor@kfupm.edu.sa","department":"ICS","researchAreas":["Machine learning","Computer networks"],"capacity":5}'
```

```json
{
  "data": {
    "id": "6b13f72ce56628bb10408ac0",
    "userId": null,
    "name": "Dr. Yahya Osais",
    "email": "advisor@kfupm.edu.sa",
    "department": "ICS",
    "title": "",
    "degree": "",
    "office": "",
    "officeHours": "",
    "bio": "",
    "researchAreas": ["Machine learning", "Computer networks"],
    "courses": [],
    "capacity": 5,
    "coordinatorOverride": null,
    "createdAt": "2026-12-05T11:36:12.820Z",
    "updatedAt": "2026-12-05T11:36:12.820Z"
  }
}
```

Validation error (400):

```
curl -X POST http://localhost:5001/api/advisors -H "Content-Type: application/json" -H "Authorization: Bearer <coordinator token>" \
  -d '{"email":"someone@gmail.com","department":"ICS","capacity":50}'
```

```json
{
  "error": {
    "message": "Some fields are not valid",
    "details": [
      { "field": "name", "message": "Name is required" },
      { "field": "email", "message": "Use a university email ending in @kfupm.edu.sa" },
      { "field": "capacity", "message": "Capacity must be a whole number from 0 to 20" }
    ]
  }
}
```

An advisor's own students:

```
curl http://localhost:5001/api/students -H "Authorization: Bearer <advisor token>"
```

```json
{
  "data": [
    {
      "id": "6b1400ce724f47ae89620684",
      "userId": "6b134ba30bb1f6bead26b31c",
      "advisorId": "6b13f72ce56628bb10408ac0",
      "name": "Sara Alharbi",
      "email": "student@kfupm.edu.sa",
      "studentNumber": "202011111",
      "program": "phd_computer_science",
      "degree": "phd",
      "nationality": "Saudi Arabia",
      "startTerm": "242",
      "createdAt": "2026-12-05T12:17:18.981Z",
      "updatedAt": "2026-12-05T12:17:18.981Z"
    }
  ],
  "total": 1
}
```

</details>

**Tests:** `docs/GradPath.advising.postman_collection.json` (advisors and students). It signs in as the coordinator, `advisor@kfupm.edu.sa` and `student@kfupm.edu.sa`, so the advisor account must be linked to an advisor profile and the student must have a record assigned to that advisor. It creates a test advisor and a test student and deletes them at the end.

## Team

| Member           | Area                                                                                                      |
|------------------|-----------------------------------------------------------------------------------------------------------|
| Hajar Alboali    | Foundation, shared interface, common pages, sign-in, settings, notifications and the administrator portal |
| Leen AlHelal     | Advisor profiles, advisor directory, advisor portal, annual reports and warning alerts                    |
| Zainab Aljarrash | Course catalog, degree plan builder, plan versions and advisor plan review (milestones out of scope)                                 |
| Maha AlSubaie    | Coordinator portal, capacity, Excel import, statistics, announcements and resources |
