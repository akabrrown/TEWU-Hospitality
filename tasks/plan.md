# TEWU Hospitality HMS — Request for Quote, Manager Allocation & Live/Local Isolation Plan

> Status: **Awaiting user sign-off** (Rule Zero pre-code checkpoint). Zero source code has been modified yet.

## 1. Root Findings from Codebase Audit (`[VERIFIED]`)

| Finding | Evidence | Impact |
|---|---|---|
| **In-memory vs. Postgres split brain** | 39 of 41 API routes read/write `tewuEngine` (RAM singleton). Only `register`, `allocation-mode`, `paystack webhook`, and `health/db` touch `getDbPool()`. `POST /api/v1/auth/login` never queries PostgreSQL. | On Vercel serverless, registered students cannot log in after a cold start, and bookings/allocations vanish across lambda instances. |
| **Mock data leaks to live production** | `TewuEngine.seedInitialData()` unconditionally seeds mock students (`stu-1`..`stu-5`), bookings, allocations (`Room 034`, `Room 014`), payments, visitors, laundry, and maintenance. `src/app/login/page.tsx` renders `DEMO_ACCOUNTS` unconditionally. | Live site displays fake residents and lets anyone see demo accounts. |
| **`students.gender` dropped in DB insert** | `dbPersistStudentRegistration()` in `src/lib/db/repository.ts` omits `gender`, even though `0001_tewu_baseline_schema.sql` defines `students.gender`. | DB-level same-gender room protection cannot work until `gender` is persisted. |
| **No DB-level RFQ / Quote lifecycle** | `bookings` table has `draft/submitted/needs_info/approved/rejected/confirmed/lapsed/cancelled/active/completed` but no `flow_type`, `quote_no`, `quoted_amount_pesewas`, `quote_sent_at`, `payment_verified_at`, or `payment_reference`. | Manager cannot run Request Quote -> Confirm Bank Payment -> Allocate Room & Bed end-to-end. |
| **Manager & Student WIP links always visible** | `ROLE_NAV.student` in `src/components/shell/app-shell.tsx`, `src/app/student/page.tsx`, and `src/components/student/apply-wizard.tsx` unconditionally show `Laundry` and `Pay & Receipts`. | Unfinished modules appear on the hosted production site. |
| **Manager allocation split & incomplete** | `src/app/manager/page.tsx` only shows `Approve & Generate Invoice` via `BookingReviewList`; manager must jump to `/manager/floor-map` separately to assign a bed, and `floor-map` ignores live DB records and dynamic category price overrides. | Manager cannot complete Quote -> Paid -> Allocate smoothly in one workflow. |

---

## 2. Mapped Skills, Rules & Workflows

| Layer | Skills / Rules Applied |
|---|---|
| **Planning & Execution** | `planning-and-task-breakdown`, `godmode-software-engineering`, `00_rule_zero_pipelines.md`, `01_anti_rationalization_tdd.md` |
| **Database & Persistence** | `godmode-database-orm-mastery`, `postgres-sql-review`, `backend-admin-database`, `06_env_secret_config_categorization.md` |
| **Auth, RBAC & Isolation** | `godmode-auth-security-hardening`, `security-hardening` (server-side role checks, IDOR checks, scrypt, CSRF/Origin checks) |
| **Frontend & Feature Flags** | `ui-ux-pro-max`, `godmode-ui-ux-anti-slop`, `05_visual_first_human_heavy.md` (strict per-field Zod validation, zero AI slop) |
| **Verification & CPU Discipline** | `test-driven-development`, `verification-before-completion`, `zero-cost-cpu-optimization.md` |

---

## 3. Target Architecture (Live vs. Localhost Isolation)

### A. Single Data-Mode Switch (`src/lib/runtime/env.ts`)
- **`getDataMode(): "live" | "local"`**
  - Returns **`"live"`** when `process.env.TEWU_DATA_MODE === "live"` OR `process.env.VERCEL === "1"` OR (`process.env.NODE_ENV === "production"` AND host is not local).
  - Returns **`"local"`** on localhost development/testing (unless explicitly forced to `"live"`).
- **Live Mode (`"live"` — Vercel / hosted):**
  - Connects **strictly** to Supabase PostgreSQL (`DATABASE_URL`).
  - **ZERO mock data.** Only real catalog tables (`rooms` 79, `beds` 150, `room_categories` 5, `institutions`, `roles`, `system_settings`) and real accounts/requests created in production.
  - **Hides** `DEMO_ACCOUNTS` quick-login buttons on `/login`.
  - **Hides** `Laundry` and `Pay & Receipts` buttons/nav links/cards AND blocks `/student/laundry` + `/student/pay` with a clean redirect/notice.
- **Local Mode (`"local"` — localhost):**
  - Stores mock/test state **locally** in a gitignored JSON file: **`.local-data/tewu-dev-store.json`** (seeded once with realistic fixtures; survives dev server restarts; resettable via one command `npm run dev:reset-data`).
  - **NEVER** opens a connection to Supabase `DATABASE_URL`, so localhost testing can **never** pollute the live database!
  - **Shows** `Laundry`, `Pay & Receipts`, and demo quick-login accounts for rapid local testing.
- **Important SSR Rule:** Feature visibility (`showWipModules`) is computed **server-side** in `AppShell` / Server Components (using `getRuntimeFlags()` + request `host` header check so even local `next build && next start` on `127.0.0.1` behaves as localhost while Vercel production hides WIP modules). Zero hydration mismatches.

### B. Request for Quote (RFQ) Lifecycle (Replaces Old Direct Checkout)

```
Student Signs Up (real DB on live / local store on localhost)
   └─> Student Logs In -> Sees Live Dashboard (/student)
         └─> Clicks "Request a Quote" (/student/apply)
               ├─ Selects Room Category, Floor Preference, Move-in Notes
               ├─ Submits -> status: "quote_requested" (QT-2027-XXXXXX)
               └─ Live Dashboard shows: "Quote Requested · Awaiting Manager"
                     │
Manager Desk (/manager)
   ├─ Sees Quote Requests Queue (real data, filterable by status)
   ├─ Step 1: Sends Quote (confirms/adjusts GH₵ amount + bank instructions) -> status: "quoted"
   ├─ Step 2: Marks Bank Payment Received (bank transfer ref + amount) -> status: "paid_confirmed"
   └─ Step 3: Allocates Room & Bed (inline dropdown OR 2-click Floor Map with same-gender lock!)
              -> status: "allocated" (allocation record created in DB, gender-checked inside transaction)
                     │
Student Dashboard (/student & /student/room)
   └─ Immediately displays real Assigned Room #, Bed #, Floor, Category, Check-In Status & privacy-safe Roommate!
```

### C. PostgreSQL Migration (`db/migrations/0002_rfq_and_gender_lock.sql`)
- Extend `bookings` table:
  - `flow_type text NOT NULL DEFAULT 'quote' CHECK (flow_type IN ('quote','direct'))`
  - `quote_no text UNIQUE`
  - `quoted_amount_pesewas bigint`
  - `quote_note text`
  - `quote_sent_at timestamptz`
  - `payment_verified_at timestamptz`
  - `payment_verified_by uuid REFERENCES users(id)`
  - `payment_reference text`
  - Expand `bookings.status` CHECK constraint to include `'quote_requested'`, `'quoted'`, `'paid_confirmed'`, `'allocated'`.
- Add PostgreSQL trigger `enforce_room_gender_lock()` on `allocations` (`BEFORE INSERT OR UPDATE`) so **even concurrent requests on Vercel** cannot assign male and female students into the same shared room (`capacity > 1`).
- Ensure `students.gender` is saved during `register` (`'male' | 'female'`).
- Add `public.announcements`, `public.complaints`, `public.incidents` only if missing (verify against lines 481-724 of `0001_tewu_baseline_schema.sql` during Phase 1).
- Enable RLS (deny-by-default for `anon`/`authenticated`) on every new table/index.

---

## 4. Key Trade-offs & Safety Guarantees

1. **Why `.local-data/tewu-dev-store.json` instead of touching Supabase for local tests?**
   - Zero chance of accidentally dropping/corrupting live production rows or showing test bookings (`"John Test"`) to real parents/students.
   - Persists across Next.js hot reloads and restarts (unlike pure RAM).
   - Gitignored in `.gitignore` so test data is never committed.
2. **Why extend `bookings` instead of creating a parallel `quote_requests` table?**
   - Reuses the existing `allocations.booking_id` FK, `bookings_one_active_per_student_semester_uidx` uniqueness guard, and floor-map assignment logic with zero duplicate schemas.
   - Backward-compatible with existing `direct` bookings on localhost.
3. **Why gate `Laundry` and `Pay & Receipts` server-side instead of just hiding CSS?**
   - Hiding via CSS still leaks routes and buttons in HTML. Server-side gating prevents navigation, omits links from rendered DOM, and returns a clean `404` / `"Coming Soon"` notice on `/student/laundry` and `/student/pay` on hosted production.

---

## 5. Phased Implementation Roadmap

- **Phase 1 — Runtime Isolation & Local Persistent Store:**
  - `src/lib/runtime/env.ts` (`getDataMode()`, `showWipStudentModules()`, `showDemoAccounts()`).
  - `.gitignore` update for `.local-data/`.
  - `src/lib/domain/engine.ts` split: `seedInitialData()` runs **only** in `"local"` mode with file persistence (`.local-data/tewu-dev-store.json`); `"live"` mode starts clean with zero mock records.
  - `npm run dev:reset-data` helper script to reset local mock store cleanly.
- **Phase 2 — Database Schema & Real Supabase Repository:**
  - Write and apply `db/migrations/0002_rfq_and_gender_lock.sql` to Supabase PostgreSQL (only schema + real catalog check, **no mock rows**!).
  - Expand `src/lib/db/repository.ts` with real parameterized SQL queries for:
    - Auth (`findUserByEmailOrPhone`, `registerStudent` including `gender`, `changePassword`, `listUsers`, `createStaffUser`, `updateUserAccount`)
    - Settings (`getSettings`, `updateBookingPeriod`, `updateAllocationMode`)
    - Live Rooms & Floor Map (`getCategoryAvailability`, `getFloorMap`, `getRoomGender`)
    - Quote Requests (`createQuoteRequest`, `listQuoteRequests`, `sendQuote`, `markQuotePaid`, `rejectQuote`)
    - Allocations & Check-in/out (`allocateBed` with transactional gender lock, `checkIn`, `checkOut`, `getStudentStay`)
    - Manager Students & Docs (`listStudents`, `verifyDocument`)
    - Manager Ops (`announcements`, `maintenance`, `complaints`, `incidents`, `expenses`, `refunds`)
- **Phase 3 — Unified Data Adapter & Wire All API Endpoints:**
  - Create a thin data layer (`src/lib/data/service.ts`) that routes transparently to **PostgreSQL** in `"live"` mode and **Local JSON Store** in `"local"` mode — zero duplicated business logic across routes!
  - Wire **all** auth, student, booking/quote, allocation, floor-map, and manager API routes through `service.ts`.
  - Add new quote endpoints:
    - `POST /api/v1/quotes` (student submits Request for Quote)
    - `GET /api/v1/quotes` (student sees own; manager/admin/owner sees all)
    - `POST /api/v1/quotes/[id]/send-quote` (manager confirms quote amount + instructions)
    - `POST /api/v1/quotes/[id]/mark-paid` (manager records confirmed bank payment + ref)
    - `POST /api/v1/quotes/[id]/reject` (manager rejects with required reason)
- **Phase 4 — Student RFQ Portal & Server-Side WIP Hiding:**
  - Rewrite `/student/apply` & `ApplyWizard` into **Request for Quote** flow (no premature bed pick or payment checkout; displays live status timeline: `Quote Requested -> Quoted -> Payment Confirmed -> Room Assigned`).
  - Update `/student` overview & `/student/room` to pull live DB state (real quote status, real assigned room/bed/floor, privacy-safe roommate).
  - Hide `Laundry` and `Pay & Receipts` from `AppShell` nav, mobile dock, and `/student` overview when on hosted/live; guard `/student/laundry` and `/student/pay` with clean Coming Soon page on live; hide `DEMO_ACCOUNTS` on live `/login`.
- **Phase 5 — Manager Portal Overhaul (Quote -> Mark Paid -> Allocate Active Now):**
  - Upgrade `/manager` with live KPIs + unified **Quote Requests & Allocation Console** (filter tabs: `Needs Quote`, `Quoted / Awaiting Bank`, `Paid — Ready to Allocate`, `Allocated`, `Rejected`).
  - Inline **Quick Allocate Room & Bed** modal directly on `/manager` (smart-filtered by category + live same-gender room lock!) **AND** keep `/manager/floor-map` synced with real Supabase records (allocations, check-in, check-out, gender badges).
  - Verify Manager sub-pages (`/manager/students`, `/manager/announcements`, `/manager/maintenance`, `/manager/expenses`, `/manager/reconciliation`) all read/write real persistence cleanly.
- **Phase 6 — Full Endpoint Cross-Check Test Suite & Verification:**
  - Automated endpoint cross-check suite verifying every single API route (auth, RBAC, IDOR, 400 validation, 409 gender mismatch, full RFQ -> Send Quote -> Mark Paid -> Allocate -> Student Sees Room flow).
  - Verify `getDataMode() === "live"` returns **0 mock rows** and `showWipStudentModules() === false` on hosted/production simulation.
  - Run `tsc --noEmit`, `eslint .`, `vitest run`, `next build`, and probe running local server routes before pushing.
  - Run pre-push `web-design-guidelines` + `chrome-devtools-mcp` checks and push to GitHub.
