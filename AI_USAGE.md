# AI Usage Declaration – SWE 363 Term Project

## Part A – Team Information

| Field | Value           |
|---|-----------------|
| Team numbers | Group 2         |
| Section | F12             |
| Project title | Grad Path       |
| Phase | 4, 5, 6 and 7      |
| Submission date | 12 December 2026 |

---

## Part B – Individual Declarations

### Phase 4

#### Member: Maha Alsubaie – 202340830 – Team Member

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:**

- Used Claude to generate an initial version of the Member 4 pages based on the team guide and existing codebase. I then reviewed the code, compared the pages with the Figma designs, made the necessary changes, organized the work into branches and pull requests, and tested the results.
- Independently developed the configurable advisor capacity feature (Edit slots, PR #40) and the “Email student” button, using Claude mainly for guidance and code review.
- Used Claude to help implement the student program importing feature based on a requirement identified during my interview with the coordinator. I reviewed the implementation, integrated it into the project, and tested it.
- Handled the integration and refinement of my assigned features, including reviewing the code, fixing issues, checking compatibility with the existing project, and verifying the results in the browser.
- Also used Claude for technical guidance on Git, GitHub, and VS Code, and for preparing documentation, including the Member 4 README section and AI_USAGE.md.

**Parts of the deliverable affected:** Coordinator pages (`src/pages/coordinator/`), shared utilities (`computeAvailability.js`, `importRules.js`, `coordinatorReports.js`), demo data files, `NavIcon.jsx`, sample Excel files, the Member 4 section of the README, and `AI_USAGE.md`.

#### Member: Zainab Aljarrash – 202347030 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** ChatGPT (GPT-5.6 Sol).

**Purposes:** Used ChatGPT to help understand my assigned requirements, generate and explain React code, implement and refine the degree-plan and course-planning features, debug errors, resolve Git merge conflicts, and align my work with the existing project and Figma design. I reviewed, adjusted, and tested the suggested code in the browser.

**Parts of the deliverable affected:** Degree-plan builder, course planning, planning components and styles, academic-rule and validation logic, related demo data, shared integration files, and Git/GitHub integration.

#### Member: Hajar alboali – 202333510 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude.

**Purposes:** I used Claude to generate and explain React code step by step, to explain git, GitHub and IntelliJ steps, to help write the README and the team guide. I applied the code in my own project, adjusted it to our team’s decisions, and tested it in the browser as each role.

**Parts of the deliverable affected:** Shared interface and sidebar; sign in, sign up, forgot and reset password; settings; notifications; the System Administrator pages (user accounts, audit log, security settings, dashboard); the repository workflow; the README and team guide; the requirements document.

**Usage Log IDs (Part C):** C01, C02, C03.

**Note:** I couldn’t restore all the conversations but I restored as much as I can.

#### Member: Leen Alhelal – 202360550 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude.

**Purpose:** Used Claude to generate code with step-by-step explanations, and made necessary adjustments where necessary.

**Parts of the deliverable affected:** Advisor, coordinator, and student views.

**User Log IDs:** C10.

### Phase 5 – Back-End

#### Member: Hajar alboali – 202333510 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (claude.ai).

**Purposes:** I used Claude to guide me step by step through MongoDB Atlas and the Node, Express and Mongoose setup, Claude wrote the first version of my back-end files (authentication with sign in, sign up, account activation and password reset; the guards `requireAuth`, `requireRole` and `blockViewOnlyChanges`; users; roster; audit events; notifications; settings; the seed script), and the Postman collection and the back-end part of the README. I read each file, asked Claude to explain it, applied it in my own project on feature branches, fixed merge conflicts with it, and tested every route myself: with curl while building each part, and with the Postman collection run through Newman against our MongoDB Atlas database (87 requests, 88 checks, 0 failed). Code went into `development` through pull requests that was approved. I kept the database password and `.env` content out of the conversations; the connection string examples use placeholders such as `<db_password>`, and the tokens that appear belong to the demo accounts.

**Parts of the deliverable affected:** `server/src/` files for authentication, users, roster, audit events, notifications and settings (models, validators, controllers, routes, `middleware/auth.js`, `utils/audit.js`, `utils/token.js`, `utils/codes.js`), the seed script `server/src/seed/seedUsers.js`, `server/.env.example` and `server/package.json`, the back-end section of `README.md`, `docs/GradPath.accounts.postman_collection.json`, and this file.

**Usage Log IDs (Part C):** P5-H1, P5-H2, P5-H3, P5-H4.

**What I can explain:** how a sign-in token (JWT) is created and checked, why passwords are stored as bcrypt hashes, what each of the three guards does, how a route is protected, how the roster controls who can sign up, how the audit and notification helpers are called from other controllers, and what each Postman folder tests.

#### Member: Zainab Aljarrash – 202347030 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:** Claude guided me step by step through my back end and wrote the first version of the files; I created each file myself and asked it to explain what I did not understand. I fixed my Phase 4 review notes, built the course catalog, degree plan, plan version and course authorization APIs, and made offerings take their title and area from the catalog. I tested every route with Postman through Newman (42 requests, 0 failed). I kept the database password out of the conversation.

**Parts of the deliverable affected:** the Course, DegreePlan, PlanVersion and CourseAuthorization models with their validators, controllers and routes; the offerings catalog check; the seed scripts and data; `docs/GradPath.planning.postman_collection.json`; Phase 4 review fixes in `src/data/`.

**Usage Log IDs (Part C):** P5-Z1.

**What I can explain:** the schemas and unique indexes, plan versions, the catalog check, input validation and status codes, and the Postman tests.

#### Member: Leen Alhelal – 202360550 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:** Claude guided me step by step through setting up my `.env`, connecting to our Atlas cluster and running the server, and explained how the request goes through the route, validators, controller and model. It then wrote the first version of my back-end files (the Advisor and Student models, validators, controllers and routes, and the demo data seed); I created each file myself on feature branches, asked it to explain the parts I did not understand, and committed each file separately. It also helped me resolve a merge conflict in `server/src/routes/index.js`, and it found and fixed a bug in its own validators (sending `null` to unassign an advisor was ignored). It wrote the Postman collection and the README section for my routes. I tested every route by hand in Postman as the coordinator, advisor and student (success cases, 400, 401, 403, 404 and 409), then ran the collection with the Collection Runner: 34 requests, 45 checks, 0 failed. I kept the database password and `.env` values out of the conversation; the tokens that appear belong to the demo accounts on my local server.

**Parts of the deliverable affected:** `server/src/models/Advisor.js` and `Student.js`, `server/src/validators/advisors.validators.js` and `students.validators.js`, `server/src/controllers/advisors.controller.js` and `students.controller.js`, `server/src/routes/advisors.routes.js` and `students.routes.js`, `server/src/routes/index.js`, `server/src/seed/seedAdvising.js`, `server/package.json`, `docs/GradPath.advising.postman_collection.json`, my section of `README.md`, and this file.

**Usage Log IDs (Part C):** P5-L1.

**What I can explain:** how a request moves through routes, validators, controller and model; why fields are validated twice; why `matchedData` keeps unknown fields out; how `requireAuth` and `requireRole` protect each route; why an advisor only sees their own students and gets 404 for someone else's; why the server counts students with one `aggregate` query; and what each Postman test checks.

#### Member: Maha Alsubaie – 202340830 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:** I used Claude to check that our team's demo data was consistent before the back end (it found that `studentId` meant two things, so I renamed the roster's university number to `studentNumber`), to write the shared back-end base in `server/` (Express app, MongoDB connection, one error handler, request validation, `src/api/client.js` and the team's `docs/backend-conventions.md`), and to set up our shared MongoDB Atlas cluster and a setup guide for the team. I used it to write the first version of my back-end files and to explain them step by step: the announcements, course resources (with file upload, and delete only when archived), import history and advisor availability override APIs and the seed script (P5-M1), and, in a second conversation (P5-M2), the course offerings API (model, validators, controller, routes, seed data, and an Excel import route), and the server side of announcement notifications. I also used it to connect my pages to the API (offerings, announcements, resources, the override history on the CCM Faculty page), to build the approximate "Needs attention" checks for the coordinator (behind plan, load below minimum, no degree plan, area rules, using Zainab's `validateProgramRequirements`), to merge my branch with Zainab's course-catalog change, and to write the Postman collections and my README sections. I also used it to protect the resources and import routes, to save the import history and the approved student list import on the server (through Hajar's roster API), and to build the coordinator's course authorization review, which I then removed because course authorizations are handled in the university portal. I applied every change on my own feature branches, compared the line counts with `git diff --stat` before each commit, and caught and fixed several files that had been emptied or changed while I was copying them. I tested each part myself against our MongoDB Atlas database: in the browser as the coordinator, student and dean, and with the Postman collections (offerings: 57 tests passed; resources: 39 tests passed, with 1 runner error that is not a failed test). Claude could not reach a database, so it tested the validation and the 401/403/400 cases without one, and I tested saving, the 409 cases and the seed data on Atlas. For the P5-M1 APIs I typed the resources, imports and override files myself while Claude explained each part, then tested every route in Postman (success and error cases) and the announcements and resources pages in the browser, including after a reload and with the server stopped. I also confirmed that capacity overrides persisted after refreshing. I merged my P5-M1 branches into development myself after each push; my later work went into development through pull requests. I kept the database password and `.env` content out of the conversations.

**Parts of the deliverable affected:** the back-end base (`server/package.json`, `server/src/app.js`, `server.js`, `config/`, `middleware/` including `upload.js`, `utils/`), `docs/backend-conventions.md`, `src/api/client.js`, `src/api/resources.js`, `src/hooks/useServerCollection.js`, `replaceCollection` in `src/context/DataContext.jsx` (shared with Hajar), `ResourcesManagePage.jsx`, `src/utils/resourceFiles.js`, the `studentNumber` rename (`src/data/roster.js`, `coordinatorReports.js`, the Students, Import, Home and Statistics pages, one line in `StudentProfilePage.jsx`), `.gitignore`, `vite.config.js`, `eslint.config.js`; `server/src/` files for announcements, resources, imports, capacity overrides and offerings (models, validators, controllers, routes, `constants/offerings.js`), `server/seed-data/` and `server/src/scripts/seed.js`; a fix to `importRoster` in `roster.controller.js` (blank study-load cell) shared with Hajar; front end: `src/api/offerings.js`, `src/api/announcements.js`, `src/api/capacityOverrides.js`, `src/api/imports.js`, `src/api/roster.js`, `src/hooks/useDegreePlans.js`, `src/hooks/useServerRoster.js`, `src/utils/importRules.js`, `src/utils/progressRules.js`, `src/utils/overrides.js`, `src/utils/coordinatorReports.js`, `coordinatorHelpers.js`, `AppLayout.jsx` and the coordinator pages (offerings, offering editor, import, import result, students, announcements, CCM Faculty override history, home page, statistics), `ImportHistoryTable.jsx`, `CoursesSchedulePage.jsx`, `routes.jsx`, the removed `RequestsPanel.jsx` and `AuthorizationDecisionDialog.jsx`; `public/samples/course-offerings-sample.xlsx`; `docs/GradPath.offerings.postman_collection.json`, `docs/GradPath.resources.postman_collection.json`; the Member 4 parts of `README.md`; and this file.

**Usage Log IDs (Part C):** P5-M1, P5-M2.

**What I can explain:** how the API works (routes, validation, controllers, models, and error handling), why duplicate records return 409, how file uploads and Excel imports work, how announcement notifications are handled, how the student-list import sends its rows to the roster API so an imported student can sign up, why I removed the authorization review, and how the approximate "Needs attention" checks are calculated. I can also explain how I tested the APIs using Postman and the browser.

### Phase 6 – Deployment

#### Member: Hajar alboali – 202333510 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (claude.ai).

**Purposes:** I used Claude to connect the front end to my back-end routes (sign in, sign up, activation, forgot and reset password, the administrator pages, notifications and the settings page), to prepare the API to serve the built front end in production, and to guide me step by step through deploying on Render with MongoDB Atlas. Claude wrote the first version of the changed files; I applied them on feature branches, read them with Claude until I could explain them, and tested the result in the browser as the student, administrator and dean, and then on the live site on my computer and my phone. I typed the production settings (`MONGODB_URI`, a new `JWT_SECRET`, `CLIENT_ORIGIN`, `NODE_ENV`, `DEMO_LINKS`) into Render myself and kept their values out of the conversations. We have no email service, so the live site shows the activation and reset links on the page (`DEMO_LINKS=true`); I know this lets anyone who knows an email reset that account, and I listed it as a known limitation. While testing the live site I asked Claude to explain and fix three problems I found (the seed script setting `hasAccount` back to false, no notification to the administrator when a student signs up, and a duplicate column in the audit log), and to write the deployment, sign-up flow and known limitations sections of the README.

**Parts of the deliverable affected:** `src/api/client.js`, `src/context/AuthContext.jsx`, `src/hooks/useApiList.js`, `src/hooks/useNotifications.js`, the sign in, sign up, activation, forgot password, reset password and settings pages, the administrator pages (dashboard, user accounts, add user, audit log, security settings), `server/src/app.js`, `server/src/config/env.js`, `server/src/utils/audit.js`, `server/src/seed/seedUsers.js`, `src/pages/admin/AuditLogPage.jsx`, the auth and users controllers, `server/.env.example`, `README.md` and this file.

**Usage Log IDs (Part C):** P6-H1, P6-H2, P6-H3, P6-H4.

**What I can explain:** how the front end sends the sign-in token with every request and signs the user out when it expires, how the page keeps its demo user in step with the database user, why the API serves the `dist` folder in production, what each environment variable does, why `JWT_SECRET` must be new in production, why Atlas needs to allow Render's addresses, and what the `DEMO_LINKS` setting changes and why it is a risk.


#### Member: Zainab Aljarrash – 202347030 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:** Claude wrote the first version of the changes that connect my pages to the API; I applied them and asked for explanations. The plan builder and the advisor's review pages now load and save through the API, and both show the plan's feedback and version history. I tested locally and on the live site, after checking in Atlas that the live database already had my data. I kept the database password out of the conversation.

**Parts of the deliverable affected:** `src/api/degreePlans.js`, `src/hooks/useServerPlans.js`, the degree plan builder, the plan review pages, `PlanHistory.jsx`, `CoursePicker.jsx`, `planning.css`.

**Usage Log IDs (Part C):** P6-Z1.

**What I can explain:** how the pages load and save plans through the API, why the advisor sees the submitted version and not the draft, and how the history compares versions.

#### Member: Leen Alhelal – 202360550 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:** Claude wrote the first version of the changes that connect my advisor and student pages to the API and explained them. The advisor directory and profiles, the advisor home, My Students and the student dashboard now load from the database, and the edit profile page saves through the API. When the team decided to drop annual reports, Claude helped me find every place that used them, and I removed the report pages and every link and data file that used them. I tested as the student and the advisor in the browser (including that a saved profile is still there after a reload), and `npm run lint` passes.

**Parts of the deliverable affected:** `src/api/advising.js`, `src/hooks/useServerAdvising.js`, `src/components/layout/AppLayout.jsx`, the advisor directory, advisor profile and edit profile pages, and the removal of annual reports (`src/routes.jsx`, `src/utils/roles.js`, `AdvisorHomePage.jsx`, `AdvisorAlertsPage.jsx`, `StudentDashboardPage.jsx`, `StudentProfilePage.jsx`, `src/data/`).

**Usage Log IDs (Part C):** P6-L1.

**What I can explain:** how the pages load advisors and students after sign in, why people are matched by email so demo ids like `adv-1` still work, why a student loads only `/students/me`, and why the profile is saved on the server before the screen changes.

#### Member: Maha Alsubaie – 202340830 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (`claude-opus-5-5`), claude.ai.

**Purposes:**

- I asked Claude to check our repository and the live site against every item in the Milestone 6 requirements. Claude unzipped a copy of the repository (without `.env`), ran `npm run lint` and `npm run build`, opened `/api/health` and the landing page on the live site, and listed what was missing: my own declaration entries, uploaded files kept on Render's temporary disk, contradictions in the README, "annual reports" text on the landing page, and duplicate files.
- Claude traced which coordinator pages load and save through the API. *Edit slots* on CCM Faculty still saved only in the browser, so Claude wrote the first version of the change that saves it with `PATCH /api/advisors/:id` (Leen's API), with a server check that refuses fewer slots than the advisor's current advisees, an audit line (`advisor_capacity_updated`) and a notification to the advisor from the server.
- Claude removed the "annual reports" text from the landing page, my Home Page key dates and my announcement seed file, rewrote the contradicting parts of the README (the project description, "What is real", "Known limitations", my coordinator section, and a new limitation for uploaded files on Render), and explained which copies of `OfferingEditorPage.jsx`, `RecordImportPage.jsx` and `OfferingsPanel.jsx` were unused. I deleted the unused copies myself.
- While checking, we found that three of my branches had never been merged into `development`: `feature/roster-import-server` (the student-list import and student counts from the server, which had also never been pushed), `fix/capacity-followups` and `feature/student-number`. I pushed the missing branch, and Claude merged the three branches and its own changes into one branch (`feature/coordinator-final`) and resolved two small conflicts (`StudentListPage.jsx` keeps both Hajar's and my roster loading; `coordinatorReports.js` keeps both the "program not set" label and `startTerm`).
- Claude helped me run the server locally (my `.env` still had the example connection string) and fix a file I had pasted into the wrong place (`auditLabels.js`), and helped me write my Phase 5 and Phase 6 entries.
- I kept the database connection string and the JWT secret out of the conversation.

**Parts of the deliverable affected:** `src/pages/coordinator/AdvisorCapacityPage.jsx`, `src/components/coordinator/EditAdvisorCapacityDialog.jsx`, `src/api/advising.js` (`saveAdvisorCapacity`), `server/src/controllers/advisors.controller.js` (`updateAdvisor`), `src/utils/auditLabels.js`, `src/pages/common/LandingPage.jsx`, `src/pages/coordinator/CoordinatorDashboardPage.jsx`, `src/pages/coordinator/StudentListPage.jsx` and `src/utils/coordinatorReports.js` (merge conflicts), `server/seed-data/announcements.json`, `README.md`, this file, and the removal of the duplicate files in `src/components/coordinator/`.

**Usage Log IDs (Part C):** P6-M1.

**What I can explain:** why *Edit slots* now saves on the server and not in the browser; why the server checks the number of slots again even though the dialog already checks it; why an advisor cannot change their own slots; how `advisor.serverId` is used to save while the page keeps the demo id; how the two merge conflicts were resolved; and why uploaded files are at risk on Render's free plan.

---

## Part C – AI Usage Log

| ID | Member | Tool (model) | Date(s) | Purpose                                                                                                                                                                                            | Part of deliverable affected | What you changed and how you verified it | Evidence file |
|---|---|---|---|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---|---|---|
| C01 | Hajar Alboali | Claude | 30 Oct | Explain git, GitHub and IntelliJ steps                                                                                                                                                             | Repository, branches, pull requests | I followed the steps myself and confirmed the result on GitHub. | Attach complete, unedited C01 Claude conversation |
| C02 | Hajar Alboali | Claude | 7 Nov | Write the README and the team guide PDF                                                                                                                                                            | Documentation | I read both, corrected anything that didn’t match our project, and checked the commands in the README on my machine. | Attach complete, unedited C02 Claude conversation |
| C03 | Hajar Alboali | Claude | 30 Oct – 10 Nov | Generate and explain React code, step by step                                                                                                                                                      | Shared interface and sidebar; sign in, sign up, forgot and reset password; settings; notifications; admin pages (users, audit log, security settings, dashboard) | I applied the code in my own project, edited it to our decisions (roles, student list rule, layout) and fixed errors. I ran each page in the browser as every role and checked the results. Code went through pull requests that had to be approved. | Attach complete, unedited C03 Claude conversation |
| C04 | Maha | Claude | 13 Nov | Generate the initial Member 4 pages. Review the capacity feature. Provide Git, GitHub, and VS Code guidance. Draft team messages and README documentation.                                         | Member 4 coordinator pages, shared utilities, demo data, sample Excel files, README | Compared the generated pages with Figma, modified the code, organized it into branches and commits, fixed issues, and tested the features in the browser. | Attach complete, unedited C04 Claude conversation |
| C05 | Maha | Claude | 14 Nov | Code review and guidance for the Email Student button. Assistance with student program importing                                                                                                   | `coordinatorReports.js`, `CoordinatorDashboardPage.jsx`, `importRules.js`, `roster.js`, `RecordImportPage.jsx`, sample Excel file | Independently implemented the e-mail Student button, including missing e-mail handling and accessibility labels. Reviewed and integrated the program import code. Verified the e-mail link, static chart, and Excel import preview using demo data. | Attach complete, unedited C05 Claude conversation |
| C06 | Maha | Claude | 14 Nov | Organize the AI declaration and supporting evidence.                                                                                                                                               | AI declaration and AI_USAGE.md (if applicable). | Reviewed the evidence against previous conversations and edited the declaration to accurately reflect my contribution and AI usage. | Attach complete, unedited C06 Claude conversation |
| A1 | Maha | Claude | 14 Nov | AI-generated initial code based on the team guide and existing codebase.                                                                                                                           | `src/pages/coordinator/` and related components and utilities. | Compared the generated pages with Figma, modified the UI and code, organized the implementation into branches and pull requests, and tested the features. | Attach complete, unedited A1 Claude conversation |
| C10 | Leen Alhelal | Claude | Nov 14 | Generating the main pages for the advisor but also making the necessary connections between all the pages.                                                                                         | Advisor, student, and coordinator pages. | I made Claude give me code files but also explain each line step by step. I changed some features that were not available on our Figma wireframe. | C10 file |
| C11 | Zainab Aljarrash | ChatGPT (GPT-5.6 Sol) | Nov 14 | Understand requirements; generate, explain, refine, and debug React code; improve UI; test functionality; and resolve Git/merge issues.                                                            | Degree-plan and course-planning features, planning components/styles, validation and demo data, shared integration files, and Git/GitHub integration. | Reviewed and adjusted the suggested code to match our requirements, existing project structure, and Figma, then tested the functionality in the browser and verified the merged repository. | Complete, unedited C11 ChatGPT conversation |
| P5-H1 | Hajar Alboali | Claude | 4 Dec | guide through MongoDB Atlas and set up the back end step by step: connect to the team cluster, `.env` and `.env.example`, port, health check                                                       | `server/.env.example`, `server/package.json`, `server/src/config/env.js`, how to run the API | I followed each step myself, started the server and opened `/api/health` to see `db: connected`. I kept `.env` out of git and restored `.env.example` to placeholders after I edited the wrong file. | Attach complete, unedited P5-H1 Claude conversation |
| P5-H2 | Hajar Alboali | Claude | 4 – 5 Dec | Write and explain authentication: User model, login, sign up, activate, forgot and reset password, change password, JWT, bcrypt, `requireAuth`, `requireRole`, `blockViewOnlyChanges`, seed script | `server/src/models/User.js`, `controllers/auth.controller.js`, `routes/auth.routes.js`, `middleware/auth.js`, `utils/token.js`, `utils/codes.js`, validators, `seed/seedUsers.js` | I applied the files on feature branches, ran `npm run seed:users`, tested sign in, `/me`, activation and reset with curl (including wrong password, expired or used links and the 403 cases), and read each file with Claude until I could explain it. Teammates approved the pull requests. | Attach complete, unedited P5-H2 Claude conversation |
| P5-H3 | Hajar Alboali | Claude | 5 Dec | Write and explain the admin and shared routes: users, audit events, notifications, settings, roster                                                                                                | `server/src/models/` (AuditEvent, Notification, Setting, RosterEntry), `controllers/`, `routes/`, `validators/`, `utils/audit.js` | I matched each route to the front-end page and its messages, tested the routes with curl as the admin, coordinator, student and dean, and checked the audit lines and notifications that were created. Each part went through its own pull request. | Attach complete, unedited P5-H3 Claude conversation |
| P5-H4 | Hajar Alboali | Claude | 5 Dec | Git help for a merge conflict and a broken `package.json` and `package-lock.json`; write the README back-end section, the Postman collection and this declaration                                  | `README.md`, `docs/GradPath.accounts.postman_collection.json`, `server/package.json`, `server/package-lock.json`, `AI_USAGE.md` | I resolved the conflict, regenerated the lock file with `npm install` and checked the result on GitHub. I ran the Postman collection with Newman against our database (87 requests, 88 checks, 0 failed) and compared the README with Maha's existing sections. | Attach complete, unedited P5-H4 Claude conversation |
| P5-Z1 | Zainab Aljarrash | Claude (`claude-opus-5-5`) | 5 Dec | Build my back end (catalog, degree plans, versions, authorization requests) and fix my Phase 4 notes | Back-end files in my Phase 5 entry | Created each file myself and tested every route with Newman: 42 requests, 0 failed. | Attach complete, unedited P5-Z1 Claude conversation and artifacts |
| P6-H1 | Hajar Alboali | Claude | 5 Dec | Connect the sign in, sign up, activation, forgot and reset password pages and the administrator pages (dashboard, user accounts, add user, audit log, security settings) to the API | `src/api/client.js`, `src/context/AuthContext.jsx`, `src/hooks/useApiList.js`, the common and administrator pages, `server/src/controllers/auth.controller.js` (resend activation) | I applied the files on `feature/connect-auth`, ran `npm run lint` and `npm run build`, and tested every page in the browser against my API: wrong password, pending account, sign out, expired token, disable and role change, duplicate email and the audit lines. | Attach complete, unedited P6-H1 Claude conversation |
| P6-H2 | Hajar Alboali | Claude | 5 Dec | Connect the notifications and settings pages (change password, notification preferences) to the API | `src/hooks/useNotifications.js`, `src/pages/common/SettingsPage.jsx` | I checked that read and read-all stay saved after a reload, that a wrong current password is refused by the server, and that preferences persist. Notifications created by other members' pages still stay in the browser, and I listed that as a known limitation. | Attach complete, unedited P6-H2 Claude conversation |
| P6-H3 | Hajar Alboali | Claude | 5 Dec | Prepare and guide the deployment: serve the built front end from the API, the `DEMO_LINKS` setting, MongoDB Atlas network access, the Render service and its environment variables; README live-site and limitations text and this declaration | `server/src/app.js`, `server/src/config/env.js`, `server/src/controllers/auth.controller.js`, `server/src/controllers/users.controller.js`, `server/.env.example`, `README.md`, `AI_USAGE.md` | I typed the production settings into Render myself, then tested the live site on my computer and phone: sign in as each role, sign up, activate, forgot and reset password, the administrator pages and the audit log. I fixed `CLIENT_ORIGIN` after I saw the real address. | Attach complete, unedited P6-H3 Claude conversation |
| P6-H4 | Hajar Alboali | Claude | 5 Dec | Explain and fix problems found on the live site: the seed resetting `hasAccount`, notify every administrator when a student signs up or activates (with a link that opens that account), the duplicate Action column in the audit log; write the deployment, sign-up flow and known limitations sections of the README | `server/src/seed/seedUsers.js`, `server/src/utils/audit.js`, `server/src/controllers/auth.controller.js`, `src/pages/admin/UserAccountsPage.jsx`, `src/pages/admin/AuditLogPage.jsx`, `README.md` | I checked in Atlas which roster rows were wrong and repaired them, then ran the sign-up and activation flow on the live site and checked the administrator's notifications, the link to the account and the audit lines. Lint passes. Each fix went through its own pull request. | Attach complete, unedited P6-H4 Claude conversation |
| P6-Z1 | Zainab Aljarrash | Claude (`claude-opus-5-5`) | 5 Dec | Connect my plan pages to the API; add feedback and version history | Front-end files in my Phase 6 entry | Ran lint and tested the full plan flow locally and on the live site. | Attach complete, unedited P6-Z1 Claude conversation and artifacts |
| P5-L1 | Leen Alhelal | Claude (`claude-opus-5-5`) | 5 Dec | Set up and run the back end; write and explain my advisors and students API, the demo seed, the Postman collection and README section; Git help with a merge conflict | Back-end files in my Phase 5 entry | Created and committed each file myself, tested every route by hand in Postman as each role, then ran the collection: 34 requests, 45 checks, 0 failed. | Attach complete, unedited P5-L1 Claude conversation and artifacts |
| P6-L1 | Leen Alhelal | Claude (`claude-opus-5-5`) | 5 Dec | Connect my advisor and student pages to the API; remove annual reports; make the advisor's degree plan page view-only | Front-end files in my Phase 6 entry | Ran `npm run lint` and tested the pages in the browser as the student and advisor, locally and on the live site, including that a saved profile stays after reloading. | Same conversation as P5-L1 (attach once) |
| P5-M1 | Maha Alsubaie | Claude (`claude-opus-5-5`) | Dec | Check the demo data (`studentNumber`); write the shared back-end base and conventions; set up Atlas; write and explain the announcements, resources (with upload), import history and availability override APIs and the seed script; connect my pages to the API; Needs attention checks; Postman collections and README sections | Back-end base and my Phase 5 files | Typed the resources, imports and override files myself while Claude explained them; tested every route in Postman (success and error cases) and the pages in the browser as the coordinator, student and dean, including after a reload and with the server stopped. | Attach complete, unedited P5-M1 Claude conversation and artifacts |
| P5-M2 | Maha Alsubaie | Claude (`claude-opus-5-5`) | Dec | Write and explain the course offerings API (with Excel import) and the server side of announcement notifications; protect the resources and import routes; save the student-list import through the roster API; build and later remove the authorization review | Offerings, notifications, roster import and route protection files in my Phase 5 entry | Applied each change on a feature branch, compared `git diff --stat` before each commit, ran the Postman collections against Atlas (offerings: 57 tests passed; resources: 39 passed) and tested the 409 cases and the seed data on Atlas. | Attach complete, unedited P5-M2 Claude conversation and artifacts |
| P6-M1 | Maha Alsubaie | Claude (`claude-opus-5-5`) | 7 Dec | Check the project and live site against the Milestone 6 requirements; connect *Edit slots* to the API; remove "annual reports" text; fix the README; remove duplicate files; merge my unmerged branches; help run the server locally; write my entries | Files in my Phase 6 entry | Copied the changes into the project, ran `npm run lint` and `npm run build`, and tested *Edit slots* locally as the coordinator (a bigger number is saved and stays after a reload, a number below the current advisees is refused) and the audit line as the admin. | Attach complete, unedited P6-M1 Claude conversation and artifacts |
---

### Phase 7 – Final Report and Demo Video

#### Member: Hajar Alboali – 202333510 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models: Claude (claude.ai).**

**Purposes:** For the final report I used Claude to draft my part: the project overview and executive summary, the technologies and tools table, the source code highlights, the open-source licence table (read from package.json and the installed packages), the learnings, limitations and future improvements, the time-sheet table (the hours are left for me to enter) and the AI usage statement. I took the screenshots myself; Claude drew the numbered callouts on them, wrote the annotation lines and placed the images in the Word file. For the demo video I used Claude to write a script and technical talking points for my part (sign up, sign in, administrator, dean and chairperson). I recorded the screen and my own voice myself, edited the video myself, and used only part of that script; I changed the rest in my own words. Claude did not edit, cut or produce the video, and no AI voice, no AI-generated video and no AI subtitles were used. I also used Claude to write a 2-minute script for the project presentation. After deployment I asked Claude to help with two fixes found on the live site (a new favicon and page title, and the coordinator's student list reading the roster from the API), to explain how our system answers the security criterion, and to help me write this declaration, the evidence folder and my AI_USAGE.md entries.

**Parts of the deliverable affected:** The final report (my sections), the script of my part of the demo video (the recording and editing are my own) and the presentation script, public/favicon.svg, index.html, src/pages/coordinator/StudentListPage.jsx, README.md, AI_USAGE.md and this declaration.

**Usage Log IDs (Part C):** P7-H1, P7-H2, P7-H3, P7-H4.

**What I can explain:** how requireAuth, requireRole and blockViewOnlyChanges protect every route and why the dean and chairperson get a 403 on any change, how sign-up checks the approved roster and hashes the password, how recordAudit and notifyAdmins work and why they never throw, how the front end stores the token and signs the user out on a 401, what the MIT, BSD and Apache-2.0 licences of our packages allow, why the demo links are a limitation, and the parts of my video narration that came from Claude's script and the parts I wrote myself.

#### Member: Zainab Aljarrash – 202347030 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (Claude Opus 5.5), claude.ai.

**Purposes:** For the final report I used Claude to check the team's draft against our repository and suggest corrections (project title, drag-and-drop and translation rows, testing figures, technology rows, licence note); I approved each correction before it was applied. I took the student portal screenshots myself; Claude drew the numbered callouts, wrote the captions and annotations for Figures 12 to 17 and placed them in the Word file. Claude also chose and explained code snippets 5 to 8 from my code, drafted learnings, limitations and future improvements (I kept only some and asked for changes), estimated my time-sheet hours from my commit times using a method and final hours that I set, and drafted my part of the AI Usage Statement and these entries. I did not use AI for the demo video: I write my own script and record my own voice and screen, with no AI editing, voice or subtitles.

**Parts of the deliverable affected:** The final report (the corrections above, Figures 12 to 17, code snippets 5 to 8, three learnings, two limitations, two future improvements, my time-sheet, my part of the AI Usage Statement) and `AI_USAGE.md`.

**Usage Log IDs (Part C):** P7-Z1, P7-Z2.

**What I can explain:** how submitting a plan saves a frozen version, how saving a draft checks every course against the catalog, how the program rules decide when Submit becomes available, how the plan page calls the API, why the prerequisite and conflict checks are a limitation, and how my time-sheet hours were estimated.

#### Member: Maha Alsubaie – 202340830 – Team Member

**Option 1 – I used AI tools in this milestone.**

**Tools and models:** Claude (Claude Opus 5.5), claude.ai.

**Purposes:** For the final report I used Claude to read the team's draft and our repository and list what was missing for the coordinator portal. I took the screenshots of the coordinator pages myself; Claude drew the numbered callouts, wrote the captions for Figures 18 to 27 and checked each caption against the code. Claude suggested code snippets from my own files (it checked `git blame` so it only chose code I wrote); I chose four, and it wrote snippets 9 to 12 and their explanations. It also drafted my learnings, limitations and future improvements, estimated my time-sheet hours from my commit times (I set Milestones 1–3 and 7 myself), and drafted my part of the AI Usage Statement and these entries. I did not use AI for the demo video: I wrote my own script and recorded my own voice and screen, with no AI editing, voice or subtitles.

**Parts of the deliverable affected:** The final report (Figures 18 to 27 and their captions, code snippets 9 to 12, three learnings, four limitations, four future improvements, my time-sheet, my part of the AI Usage Statement) and `AI_USAGE.md`.

**Usage Log IDs (Part C):** P7-M1.

**What I can explain:** how availability is worked out from the share of slots used and why an override always wins, why the server checks the number of slots again, how the offerings import uses one catalog query and one `bulkWrite` and why existing offerings keep their status, how the schedule finds time clashes, and how my time-sheet hours were estimated.

#### Phase 7 – AI Usage Log

| ID | Member | Tool (model) | Date(s) | Purpose | Part of deliverable affected | What you changed and how you verified it | Evidence file |
|---|---|---|---|---|---|---|---|
| P7-H1 | Hajar Alboali | Claude | 10 Dec | Draft my part of the final report: project overview and executive summary; technologies and tools; annotate my screenshots and write their captions; source code highlights; open-source licence table; learnings, limitations and future improvements; time-sheet table; AI usage statement | Final report (my sections) | I compared each code snippet with the real files in the repository, took all screenshots myself and checked the annotation numbers against them, checked the package versions and licences in package.json and node_modules, removed claims that were not true for our system, and entered my own hours in the time-sheet. | Attach complete, unedited P7-H1 Claude conversation and artifacts |
| P7-H2 | Hajar Alboali | Claude | 10 Dec | Write a script and technical talking points for my part of the demo video (I used only part of it and changed the rest myself) and a 2-minute presentation script | Narration script of my part of the demo video and presentation script (the recording and editing are my own work) | I recorded the screen and my own voice on the live site and in IntelliJ and edited the video myself, kept secrets and settings pages off the screen, and checked that my part fits the time. No AI voice, AI editing or AI subtitles. | Attach complete, unedited P7-H2 Claude conversation and artifacts |
| P7-H3 | Hajar Alboali | Claude | 7–10 Dec | Fixes after deployment: new favicon and page title; coordinator student list reads the roster from the API; explain how our system meets the security criterion | public/favicon.svg, index.html, src/pages/coordinator/StudentListPage.jsx, README.md | I checked the favicon in a private window, checked the student list against the roster (signed up or not) in the coordinator view, ran npm run lint and merged each change through its own pull request. | Attach complete, unedited P7-H3 Claude conversation and artifacts |
| P7-H4 | Hajar Alboali | Claude | 10 Dec | Write this declaration and the evidence folder; add my Phase 7 entries to AI_USAGE.md | This declaration, the evidence zip, AI_USAGE.md | I read every row and every file list and corrected them. Each teammate completes their own block, rows and signature. | Attach complete, unedited P7-H4 Claude conversation and artifacts |
| P7-Z1 | Zainab Aljarrash | Claude (Claude Opus 5.5) | 11 Dec | Check the report against the repository and correct shared sections; annotate my screenshots; choose and explain my code snippets; draft learnings, limitations and future improvements; estimate my time-sheet from my commits | Final report (corrections, Figures 12–17, snippets 5–8, my reflections, my time-sheet) | I approved or rejected every change one at a time, took the screenshots myself and checked each annotation, compared the snippets with my files in the repository, kept only the reflections I agreed with, and set the time-sheet method and final hours myself. I corrected Claude when it was wrong, for example about how our pull requests were approved. | Attach complete, unedited P7-Z1 Claude conversation and artifacts |
| P7-Z2 | Zainab Aljarrash | Claude (Claude Opus 5.5) | 11 Dec | Draft my part of the AI Usage Statement and these AI_USAGE.md entries | AI Usage Statement in the report, `AI_USAGE.md` | I read every line and checked it against my earlier declarations. | Same conversation as P7-Z1 (attach once) |
| P7-M1 | Maha Alsubaie | Claude (Claude Opus 5.5) | 11 Dec | Check the report draft against the repository; annotate my screenshots and write their captions; choose and explain my code snippets; draft my reflections; estimate my time-sheet from my commits; draft my part of the AI Usage Statement and these entries | Final report (Figures 18–27, snippets 9–12, my reflections, my time-sheet, my AI statement), `AI_USAGE.md` | I took the screenshots myself and approved every step one at a time. I chose which snippets to include, and corrected Claude when it treated my design choices (raw program keys, repeated import rows) as bugs. I set the time-sheet hours for Milestones 1–3 and 7 myself. | Attach complete, unedited P7-M1 Claude conversation and artifacts |

## Team Statement

We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member name | KFUPM ID | Signature | Date    |
|---|---|---|---------|
| Zainab Aljarrash | 202347030 | ZainabJ | Dec 5th |
| Hajar Alboali | 202333510 | Hajar | Dec 5th  |
| Leen Alhelal | 202360550 | LeenH | Dec 5th |
| Maha Alsubaie | 202340830 | Maha | Dec 5th |
