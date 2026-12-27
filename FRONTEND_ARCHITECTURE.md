# LMF — Frontend Architecture Guide

This document maps everything currently running in the **React + Vite + TypeScript** frontend (`src/`). All state, auth, and demo workflows currently run client-side in `localStorage` so you can test all implemented roles immediately with zero server setup.

---

## Tech Stack
- **React 19** + **Vite 6** + **TypeScript 5.8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM 7** (role-protected routing)
- **Framer Motion 12** (Gate transition, micro-interactions)
- **Recharts 3** (live analytics charts)
- **Lucide React** (icons)
- **React Hook Form + Zod** (public Contact login/signup validation)

---

## Entry & Role Structure

| Area | Route Prefix | Shell Layout | Demo Account | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Welcome Gate** | `/`, `/welcome` | `Welcome.tsx` + `GateTransition.tsx` | Unauthenticated only | Live |
| **Public Website** | `/explore` | `Home.tsx` (`Navbar` + sections + `Footer`) | Public | Live |
| **Unified Login** | `/login` | `Login.tsx` (24h session expiry) | All 4 accounts | Live |
| **Phase 1: Owner** | `/owner/*` | `OwnerLayout.tsx` | `owner@lmfgym.com` / `Owner@123` | Live |
| **Phase 2: Vice Admin** | `/admin/*` | `AdminLayout.tsx` (branch-locked) | `admin@lmfgym.com` / `Admin@123` | Live |
| **Phase 3: Trainer** | `/trainer/*` | `TrainerLayout.tsx` (assigned-member locked) | `trainer@lmfgym.com` / `Trainer@123` | Live |
| **Phase 4: Member** | `/member/*` | `PhasePending.tsx` | `member@lmfgym.com` / `Member@123` | Pending |

---

## State & Scoping Layer (`src/gms/`)

| File | Responsibility |
| :--- | :--- |
| `types.ts` | Canonical TypeScript models shared across all roles (future MongoDB mirror) |
| `GmsContext.tsx` | Centralized database state & CRUD actions (`localStorage['lmf_gms_db_v4']`) |
| `AuthContext.tsx` | Mock authentication, signup, 24h session expiry (`localStorage['lmf_gms_session_v1']`) |
| `ProtectedRoute.tsx` | Role-level route guard |
| `seedData.ts` | Small, logically connected IST/INR seed dataset |
| `hooks/useBranchScope.ts` | Branch access guard for Owner vs Vice Admin |
| `hooks/useTrainerScope.ts` | Strict `assignedTrainerId` guard for Trainers |
| `config/permissions.ts` | Shared capability resolver (`resolveCapabilities`) |
| `equipmentUtils.ts` | Live equipment availability, repeat-breakdown & lifetime cost math |
| `activityStats.ts` | Local-timezone GitHub-style attendance heatmap & streak math |

---

## Key Frontend Modules

### `src/gms/pages/owner/` (Phase 1)
- Dashboard, Branches, Members, Member Profile, Trainers, Trainer Profile, Plans, Attendance, Payments, Expenses, Salaries, Equipment (+ Details & Maintenance History), Products, Maintenance, WhatsApp, Birthdays, Reports, **Approvals & Closings (`OwnerApprovalsCenter.tsx`)**, Settings.

### `src/gms/pages/admin/` (Phase 2)
- Branch Dashboard (Targets + Alerts + 5 charts), Members (+ Branch Transfer Request), Trainers, Attendance (+ Audited Manual Corrections), Memberships (+ Discount Limit Policy), Payments (+ Reversal Request, no Delete), Expenses (+ Approval Threshold), Salaries (+ Salary Change Request), Equipment (reused, branch-locked), Products (+ Sales & Low-Stock Alerts), Maintenance, WhatsApp, Birthdays, **Daily Closing & Reconciliation**, Approvals, Branch Reports, **Append-Only Activity Logs**, Profile, Settings.

### `src/gms/pages/trainer/` (Phase 3)
- Coach Dashboard, Assigned Members, Trainer-Safe Member Detail (preserves reassignment history), Fitness Assessments (body measurement deltas), Member Progress (+ Consent-gated photos & AI Report Generator), Follow-ups, Workout Plans & Templates (Phase 4 ready), Exercise Library (11 categories + custom), Workout Calendar (double-booking & approved-leave protection), Training Sessions, Group Training (capacity enforced), **AI Workout Assistant (simulated) & FORMFIT Computer Vision Scaffold**, My Tasks, My Schedule, Leave Requests, Private Messages, Notifications, My Performance, **My Payments (read-only)**, My Profile, Settings.

---

## Demo-Only Boundaries (Replace Before Production)
- `localStorage` persistence (`GmsContext.tsx`) → replace with REST API calls to Express + MongoDB (see [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md)).
- Simulated fingerprint devices, WhatsApp logs, AI Workout suggestions, and FORMFIT CV scaffold are clearly labelled inside the UI.
- Real authorization, password hashing, and document storage **must** be enforced on the backend before live gym use.
