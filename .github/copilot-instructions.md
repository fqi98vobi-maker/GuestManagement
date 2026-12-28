# Guesthouse Pro workspace instructions

## Project layout

- This is an ESM JavaScript monorepo: `client/` is React 18 + Vite, and `server/` is Express 5 + Mongoose.
- Keep public and authenticated behavior separated:
  - Public HTTP routes belong in `server/src/routes/public.js`.
  - Admin HTTP routes belong in `server/src/routes/admin/`.
  - Shared Mongoose models belong in `server/src/models.js`.
  - Reusable server logic belongs in `server/src/services/`.
  - React pages/components belong in `client/src/pages/` and `client/src/components/`.
- Start in existing files and follow the project's compact, semicolon-terminated JavaScript style.
- Do not introduce TypeScript or a separate server framework unless the task explicitly requires one.

## Setup and validation

- Use Node.js 20.19+ and a local MongoDB instance.
- Server setup: `cd server && cp .env.example .env`, then set `MONGO_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, and any optional mail/retention values.
- Client setup: `cd client && cp .env.example .env`; `VITE_API_URL` must point to the API origin.
- Run server tests with `cd server && npm test`.
  - `api.test.js` replaces `MONGO_TEST_URI` or the default `guesthouse_test` database and drops it. Never run it against a development/production database.
- Run client validation with `cd client && npm run build`.
- Use `npm run dev` in each app when an interactive development server is needed:
  - API default: `http://localhost:4000`
  - Vite default: `http://localhost:5173`
- Admin URL: `http://localhost:5173/#/admin`.

## Backend conventions

- Preserve the existing API response shapes and machine-readable error codes such as `INVALID_INPUT`, `NOT_FOUND`, `UNAUTHORIZED`, `CLOSED`, `PERIOD`, `FULL`, and `DUPLICATE`.
- Put request parsing and normalization in `server/src/validation.js` or the route's existing validation pattern. Validate ObjectIds, dates, member limits, phone numbers, email addresses, and photo data before database writes.
- Add Mongoose constraints and indexes in `server/src/models.js` for persisted invariants.
- Keep password handling with `bcryptjs`, session invalidation with `passwordVersion`, and admin authorization with `requireAdmin`/`requireOwner`.
- Preserve CSRF/origin checking, HTTP-only session cookies, rate limits, and upload authorization. Do not weaken cookie or CORS settings.
- Treat dates as KST calendar strings in `YYYY-MM-DD`; do not replace the project's date logic with timezone-dependent browser/local dates.
- Preserve registration locking and stay availability behavior. Keep capacity calculations, `StayLock` records, duplicate submissions, and audit logging consistent for create/update/cancel/delete flows.
- Upload files are served from `server/uploads/`. Store only their public paths in data where existing code does so; do not return filesystem absolute paths.
- The test suite starts the API process in-band. Avoid changing `index.js` imports or process startup in ways that break that test pattern.

## Frontend conventions

- Preserve the hash-based routing in `client/src/main.jsx`: `#/`, `#/list`, `#/house/:id`, `#/register/:id`, `#/success`, and `#/admin`.
- Use `client/src/api.js` for JSON API calls and uploads. Preserve `credentials: 'include'`, API URL construction, 204 handling, and unauthorized-event behavior.
- Keep public UI copy synchronized in `client/src/i18n.js` for both `en` and `zh`. Admin-specific translations live with the admin modules.
- Reuse existing components and utilities for people, photos, summaries, calendars, dates, and API calls instead of duplicating them.
- Use current React patterns in the repository: function components and hooks, plus local state unless data naturally belongs at the app level.
- Preserve image fallbacks and public upload URL handling via `client/src/api.js`.

## Change workflow

- Make the smallest complete change and update directly related tests.
- For behavior changes, add or update the focused cases in `server/test/api.test.js` and run the smallest relevant validation first.
- Before editing, inspect the route, model, service, and UI files that participate in the flow.
- When changing an API contract, wire every relevant caller in both public/admin clients and update errors shown in `client/src/i18n.js`.
- Do not edit generated build output, `node_modules/`, uploaded assets, or archived ZIP files unless the task explicitly targets them.
- Do not commit secrets or real `.env` values. The `.env.example` files document required configuration.
