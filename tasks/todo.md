# TEWU HMS Implementation Checklist

## Phase 1: Runtime Isolation & Local Persistent Store
- [ ] Add `src/lib/runtime/env.ts` (`getDataMode`, `showWipStudentModules`, `showDemoAccounts`)
- [ ] Add `.local-data/` to `.gitignore` and add `dev:reset-data` script in `package.json`
- [ ] Gate `TewuEngine.seedInitialData()` behind `getDataMode() === "local"` with JSON persistence in `.local-data/tewu-dev-store.json`
- [ ] Checkpoint: Verify live mode starts with 0 mock students/bookings/allocations/payments

## Phase 2: Database Migration & Repository
- [ ] Verify remaining tables in `db/migrations/0001_tewu_baseline_schema.sql`
- [ ] Create and apply `db/migrations/0002_rfq_and_gender_lock.sql` to Supabase PostgreSQL (quote columns + gender-lock trigger + RLS)
- [ ] Ensure `dbPersistStudentRegistration` saves `gender`
- [ ] Build complete parameterized SQL methods in `src/lib/db/repository.ts` (auth, settings, rooms, floor-map, quotes, allocations, check-in/out, manager ops)

## Phase 3: Unified Service Layer & API Routes
- [ ] Create `src/lib/data/service.ts` routing cleanly between Supabase (live) and local JSON store (local)
- [ ] Wire `login`, `register`, `change-password`, `profile`, `settings/*`, `floor-map`, `rooms/available`, `allocations/*`, `bookings/*`, and `manager/*` routes to `service.ts`
- [ ] Implement `/api/v1/quotes`, `/api/v1/quotes/[id]/send-quote`, `/api/v1/quotes/[id]/mark-paid`, `/api/v1/quotes/[id]/reject`
- [ ] Checkpoint: All routes pass Zod validation, RBAC, IDOR checks, and `tsc --noEmit`

## Phase 4: Student RFQ Portal & Live Feature Gating
- [ ] Replace `/student/apply` wizard with **Request for Quote** form & live status tracker
- [ ] Update `/student` dashboard and `/student/room` to read live quote & allocation state
- [ ] Hide `Laundry` and `Pay & Receipts` buttons/nav/cards on live; keep visible on localhost
- [ ] Guard `/student/laundry` and `/student/pay` on live with clean Coming Soon page
- [ ] Hide `DEMO_ACCOUNTS` quick-login buttons on live `/login`

## Phase 5: Manager Portal Quote -> Paid -> Allocate Workflow
- [ ] Upgrade `/manager` with live KPIs and tabbed **Quote & Allocation Queue**
- [ ] Add inline **Quick Allocate Room & Bed** picker (category + same-gender room lock)
- [ ] Sync `/manager/floor-map` with real DB allocations, check-in/out, and `paid_confirmed` bookings
- [ ] Verify `/manager/students`, `/manager/announcements`, `/manager/maintenance`, `/manager/expenses`, `/manager/reconciliation`

## Phase 6: Full Endpoint Cross-Check & Production Ship
- [ ] Write & run `tests/endpoint-crosscheck.test.ts` covering all endpoints, RFQ E2E, gender lock, live 0-mock guarantee, and WIP gating
- [ ] Run `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, and `npm run build`
- [ ] Verify live `db` row counts (catalog present, zero test records)
- [ ] Run pre-push checks (`web-design-guidelines`, `chrome-devtools-mcp`) and push to `origin/main`
