# Gatepass: Event Ticket Booking System

A full-stack event ticketing app built for the Incubyte TDD kata. Users register, browse and search upcoming events, book a chosen number of tickets and cancel before the event starts. Admins manage events and seats.

- **Backend:** Node.js + TypeScript, Express, SQLite (`better-sqlite3`), JWT auth, Vitest + Supertest
- **Frontend:** React + TypeScript (Vite), Tailwind CSS v4, React Router
- **Database:** SQLite file (`backend/data/tickets.db`), created automatically

## Run it locally

Requires Node.js 20+.

```bash
# 1. Install both apps
npm run install:all

# 2. Backend (http://localhost:4000)
npm run seed        # optional: admin, demo user and 8 sample events
npm run dev:api

# 3. Frontend (http://localhost:5173) in a second terminal
npm run dev:web
```

Seeded accounts: `admin@example.com / Admin@1234` (admin), `demo@example.com / Demo@1234` (user).
Configuration (all optional) via env vars: `PORT`, `DB_FILE`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. **Set `JWT_SECRET` in any real deployment.**

Run the tests: `npm test` (watch mode: `npm run test:watch --prefix backend`; coverage: `npm run coverage --prefix backend`).

## API

All endpoints except auth and `/api/health` require `Authorization: Bearer <token>`. Errors look like `{ "error": { "code": "...", "message": "..." } }`.

| Method | Path                        | Access | Notes                                                                                                      |
| ------ | --------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`        | public | `{name,email,password}`. Always creates a normal user.                                                     |
| POST   | `/api/auth/login`           | public | Returns `{user, token}`                                                                                    |
| GET    | `/api/events`               | user   | Upcoming events, soonest first                                                                             |
| GET    | `/api/events/search`        | user   | `q` (name or venue), `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `includePast=true` |
| GET    | `/api/events/:id`           | user   |                                                                                                            |
| POST   | `/api/events`               | admin  | Duplicate `code` returns 409                                                                               |
| PUT    | `/api/events/:id`           | admin  | Partial update; seats change via add-seats/bookings only                                                   |
| DELETE | `/api/events/:id`           | admin  | Blocked (409) if an upcoming event has confirmed bookings                                                  |
| POST   | `/api/events/:id/book`      | user   | `{ "tickets": 2 }`                                                                                         |
| POST   | `/api/events/:id/add-seats` | admin  | `{ "seats": 50 }`                                                                                          |
| GET    | `/api/bookings/me`          | user   | Includes event details and a `cancellable` flag                                                            |
| POST   | `/api/bookings/:id/cancel`  | owner  | Restores seats                                                                                             |

## Business rules and where they live

| Rule                                                                                       | Enforced in                                                                                                                                              |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unique event code (case-insensitive), on create and update                                 | `EventService.assertCodeFree` + DB `UNIQUE` constraint                                                                                                   |
| Tickets are a whole number >= 1 and <= seats available; seats unchanged on failure         | `BookingService.book` (conditional `UPDATE ... WHERE seats_available >= ?` inside a transaction, so seats can never go negative, even under concurrency) |
| No booking of events that have started                                                     | `BookingService.book`                                                                                                                                    |
| Booking stores user, event, tickets, total (price at booking time x tickets), time, status | `bookings` table, `total_cents` snapshot                                                                                                                 |
| Cancel: owner only, before start, once only, seats returned                                | `BookingService.cancel`                                                                                                                                  |

Design notes: money is stored as integer cents; the clock is injected (`now`) so time rules are tested deterministically; services hold the business logic and know nothing about HTTP (SRP), routes are thin; one error type (`AppError`) maps to HTTP in a single handler. Event times are stored in UTC and shown in the viewer's timezone.

## Project layout

```
backend/src   app.ts (wiring) · db.ts · errors.ts · middleware/ · routes/ · services/
backend/tests authService · eventService · bookingService · api (HTTP level)
frontend/src  pages/ · components/ · lib/ (api client, formatting) · auth.tsx
docs/         screenshots/ · TEST_REPORT.md
```

## Screenshots

|                                                     |                                                  |
| --------------------------------------------------- | ------------------------------------------------ |
| ![Login](docs/screenshots/01-login.png)             | ![Events](docs/screenshots/02-events.png)        |
| ![Search](docs/screenshots/03-search.png)           | ![Book](docs/screenshots/04-book-modal.png)      |
| ![My bookings](docs/screenshots/05-my-bookings.png) | ![Admin](docs/screenshots/06-admin.png)          |
| ![Admin form](docs/screenshots/07-admin-form.png)   | ![Mobile](docs/screenshots/08-mobile-events.png) |

## Test report

79 backend tests, all passing, ~97% statement coverage. Full output: [docs/TEST_REPORT.md](docs/TEST_REPORT.md). The frontend has no automated tests; it was verified by driving the real app in a browser (screenshots above).

## My AI Usage

### Tools Used

Claude (claude.ai) was used as an AI coding assistant during the development of this project.

### How I Used AI

I used Claude to help generate the initial backend implementation, test cases, and React frontend based on the Incubyte Event Ticket Booking kata requirements. I reviewed the generated code, worked through setup and dependency issues on my Windows environment, and ran the backend test suite to verify the implementation.

I also personally launched the application and tested the main user workflows, including login, ticket booking, booking cancellation, and admin event creation and editing.

### Reflection

AI helped accelerate the initial development and provided a useful starting point for understanding the project structure and implementation. However, generated code still required verification and debugging. I learned the importance of testing rather than blindly trusting generated output, and gained a better understanding of transaction-based seat updates, storing money as integer cents, and using an injected clock to test time-dependent business rules.

The Git history was organized retrospectively into test-first and implementation commits to make the development stages easier to review; it does not represent commits made during each original test-driven development cycle.
