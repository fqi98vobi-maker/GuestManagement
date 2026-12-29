# Guesthouse Pro

> Full-stack guesthouse registration management system — portfolio project

## Overview

Guesthouse Pro is a complete stay-registration platform for small guesthouses. It covers the
full lifecycle from browsing properties and checking availability to group registration,
administrator approval, statistics, and Excel exports. Built as a portfolio project to
demonstrate full-stack development skills.

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 6, React Router (hash-based), Leaflet (maps), Chart.js (dashboard) |
| **Backend** | Express 5, Node.js 20+ |
| **Database** | MongoDB, Mongoose |
| **Auth** | Session-based (express-session, connect-mongo, bcryptjs) |
| **Export** | xlsx (Excel generation) |
| **Email** | Nodemailer (optional SMTP notifications) |
| **Security** | Helmet, CORS, CSRF protection, rate limiting |

## Architecture

```
guesthouse-pro/
├── client/          # React SPA (Vite)
│   └── src/
│       ├── admin/   # Admin dashboard (Dashboard, Records, Users, Settings)
│       ├── components/  # Shared components (Calendar, MapView, Photo, etc.)
│       ├── pages/   # Public pages (Register, Home, Guesthouse detail)
│       └── ...
├── server/          # Express API
│   └── src/
│       ├── routes/  # REST endpoints (public + admin)
│       ├── models.js    # Mongoose schemas
│       ├── services/    # Business logic (availability, quote, retention, mail)
│       └── ...
```

## Key Features

### Public Side
- Browse guesthouses with search/filter (name, location, price, capacity)
- View property details with photo carousel, facilities, map, and availability calendar
- Register a group (representative + members) with validation and consent
- Look up existing registrations by email and phone
- Edit pending registrations

### Admin Side
- Dashboard with occupancy board, revenue charts, KPIs, and performance metrics
- Registration management: search, edit, approve, cancel, delete
- Guest management: view all guests across registrations
- Guesthouse management: CRUD with photos, pricing, availability periods
- Team access: add/remove admin users (owner only)
- Site settings: site name, introduction text, mail sender configuration
- Excel exports (per-guesthouse sheets, selected registrations)
- Audit log tracking for registration changes

### Technical Highlights
- **Concurrency control**: Queue-based request processing to prevent overbooking
- **Retention policy**: Automatic deletion of old registration data
- **Photo handling**: Client-side image compression to base64 (no external storage needed)
- **Responsive design**: Mobile-friendly layouts with dark theme
- **Rate limiting**: Brute-force protection on auth and registration endpoints

## Local Setup (requires Node.js 20.19+ and a local MongoDB)

Use two PowerShell terminals. Do not overwrite `.env` if it already exists.

### API terminal

```powershell
Set-Location .\server
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
```

On first run, check `MONGO_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, and
`ADMIN_EMAIL` in `server\.env`. When creating a new admin account or resetting
the password, set `ADMIN_PASSWORD` to a strong password of 10–72 UTF-8 bytes.
Set `SESSION_SECRET` to a random value generated with the example command.
Do not commit the real `.env` to the repository.

```powershell
npm run admin  # Run only for the first admin account or an intentional password reset
npm run seed   # Optional: add sample guesthouse data for local development
npm run dev
```

### Client terminal

```powershell
Set-Location .\client
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

The default addresses are API `http://localhost:4000` and client
`http://localhost:5173`. New registrations and edits are saved as `Pending`,
and an administrator approves them by changing the status to `Confirmed` on the
stay registration screen in `#/admin`. SMTP settings are not required for
registration and are only used optionally for status notifications.

## Database

Admin (one account) · Guesthouse (facilities · photos included) · Registration (representative + members = one group) · StayLock · AuditLog

## API

| Path | Status |
|---|---|
| POST /api/admin/auth/login, logout · GET me · PUT password | Implemented |
| GET /api/guesthouses, /:id | Implemented |
| POST /api/registrations (duplicate check, pending administrator approval) | Implemented |
| POST /api/registrations/lookup (email+phone), PUT /api/registrations | Implemented |
| /api/admin/guesthouses, registrations, guests, stats, exports, settings | Implemented |

When deploying, serve the client and API under the same parent domain
(cookie SameSite=Lax).

Admin UI: http://localhost:5173/#/admin (the first login account uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server\.env`)

## Portfolio Demo

Guesthouse Pro demonstrates the full stay-registration flow: browsing
guesthouses, checking dates and capacity, registering a group, looking up a
registration, administrator approval, guesthouse management, statistics, and
Excel exports.
The client is React 18 + Vite, the API is Express 5, the data store is
MongoDB/Mongoose, and administrator authentication is session-based.

The three guesthouses created by `npm run seed` are **fictional portfolio
examples**. Their locations, photos, descriptions, prices, and operating
information are samples for screen demonstrations, so replace them with
verified guesthouse information before publishing this as a real booking
service. The default seed command only adds the samples that are missing.

To refresh the three existing sample guesthouses in a separate local portfolio
database, run:

```powershell
Set-Location .\server
npm run seed -- --refresh-demo-listings
```

This command only updates the sample guesthouse records with matching names; it
does not delete registration data or any other guesthouses. Do not run it
against a production database.

Set the evaluation admin account separately using `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `server\.env`, and do not expose the account credentials or
real guest information. New registrations, administrator approval, and the
dashboard/report flows can all be demonstrated. The registration screen
separates new registrations from lookup of existing ones.

The public flow runs `#/list` → `#/house/:id` → `#/register/:id`, and the
administrator features can be demonstrated at `#/admin`.

## Verification

Client production build:

```powershell
Set-Location .\client
npm run build
```

Server API tests:

```powershell
Set-Location .\server
$env:MONGO_TEST_URI = 'mongodb://127.0.0.1:27017/guesthouse_test'
npm test
```

The tests erase the specified test database and recreate it. Do not point
`MONGO_TEST_URI` at a development or production database.

## Local setup (requires Node.js 20.19+ and a local MongoDB)

Use two PowerShell terminals. Do not overwrite `.env` if it already exists.

### API terminal

```powershell
Set-Location .\server
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
```

On first run, check `MONGO_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, and
`ADMIN_EMAIL` in `server\.env`. When creating a new admin account or resetting
the password, set `ADMIN_PASSWORD` to a strong password of 10–72 UTF-8 bytes.
Set `SESSION_SECRET` to a random value generated with the example command.
Do not commit the real `.env` to the repository.

```powershell
npm run admin  # Run only for the first admin account or an intentional password reset
npm run seed   # Optional: add sample guesthouse data for local development
npm run dev
```

### Client terminal

```powershell
Set-Location .\client
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

The default addresses are API `http://localhost:4000` and client
`http://localhost:5173`. New registrations and edits are saved as `Pending`,
and an administrator approves them by changing the status to `Confirmed` on the
stay registration screen in `#/admin`. SMTP settings are not required for
registration and are only used optionally for status notifications.

## DB
Admin (one account) · Guesthouse (facilities · photos included) · Registration (representative + members = one group) · StayLock · AuditLog

## API
| Path | Status |
|---|---|
| POST /api/admin/auth/login, logout · GET me · PUT password | Implemented |
| GET /api/guesthouses, /:id | Implemented |
| POST /api/registrations (duplicate check, pending administrator approval) | Implemented |
| POST /api/registrations/lookup (email+phone), PUT /api/registrations | Implemented |
| /api/admin/guesthouses, registrations, guests, stats, exports, settings | Implemented |

When deploying, serve the client and API under the same parent domain
(cookie SameSite=Lax).

Admin UI: http://localhost:5173/#/admin (the first login account uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server\.env`)

## Portfolio demo

Guesthouse Pro demonstrates the full stay-registration flow: browsing
guesthouses, checking dates and capacity, registering a group, looking up a
registration, administrator approval, guesthouse management, statistics, and
Excel exports.
The client is React 18 + Vite, the API is Express 5, the data store is
MongoDB/Mongoose, and administrator authentication is session-based.

The three guesthouses created by `npm run seed` are **fictional portfolio
examples**. Their locations, photos, descriptions, prices, and operating
information are samples for screen demonstrations, so replace them with
verified guesthouse information before publishing this as a real booking
service. The default seed command only adds the samples that are missing.

To refresh the three existing sample guesthouses in a separate local portfolio
database, run:

```powershell
Set-Location .\server
npm run seed -- --refresh-demo-listings
```

This command only updates the sample guesthouse records with matching names; it
does not delete registration data or any other guesthouses. Do not run it
against a production database.

Set the evaluation admin account separately using `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `server\.env`, and do not expose the account credentials or
real guest information. New registrations, administrator approval, and the
dashboard/report flows can all be demonstrated. The registration screen
separates new registrations from lookup of existing ones.

The public flow runs `#/list` → `#/house/:id` → `#/register/:id`, and the
administrator features can be demonstrated at `#/admin`.

## Verification

Client production build:

```powershell
Set-Location .\client
npm run build
```

Server API tests:

```powershell
Set-Location .\server
$env:MONGO_TEST_URI = 'mongodb://127.0.0.1:27017/guesthouse_test'
npm test
```

The tests erase the specified test database and recreate it. Do not point
`MONGO_TEST_URI` at a development or production database.
