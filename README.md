# LMF — Leon Maestro De Fitness

A dark-luxury, multi-branch fitness website and **Gym Management System (GMS)** built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Recharts.

> **Demo Notice:** All data, authentication, fingerprint check-ins, and WhatsApp logs in this build are demonstration records persisted client-side in `localStorage`. No backend server or real credentials are required to explore the app.

---

## Key Features

### 1. Cinematic Welcome Gate (`/` & `/welcome`)
- Entry experience displayed to unauthenticated visitors featuring floating glassmorphism cards with subtle GPU-only vertical drift, spring-based 3D mouse tilt, and cursor-tracking spotlight sheen.
- **Gate Opening transition:** Selecting a card closes two brushed obsidian doors with a luminous crimson-to-white seam and split LMF lion medallion, swaps the route silently underneath, and parts the doors to reveal the live destination page.
- **Smart routing:**
  - **New Here? → Explore Now** opens the public website at `/explore`.
  - **Welcome Back → Login to Your Account** goes directly to `/login`.
  - **Authenticated users** automatically skip the welcome screen straight to their role dashboard.
  - **Expired sessions** redirect directly to `/login` with an expiration notice.
- Respects `prefers-reduced-motion` accessibility preferences.

### 2. Public Website (`/explore`)
- Floating sticky navbar with smooth section scrolling, mobile drawer, and direct **`Login`** CTA.
- Full-viewport hero, brand story, interactive training programs, trainer showcase, branch locations, testimonials, membership CTA, and footer.
- Integrated **Login / Sign Up** portal in the Contact section (new demo member sign-ups persist into the centralized GMS database and are immediately visible in the Owner dashboard).

### 3. Role-Based Gym Management System (4-Phase Rollout)
Unified login at `/login` with protected routes, branch-aware architecture, and a **24-hour session expiration** check.

| Phase | Role | Route | Status |
| :--- | :--- | :--- | :--- |
| Phase 1 | **Owner / Main Admin** | `/owner/dashboard` | Live (all 18 pages) |
| Phase 2 | **Vice Admin / Branch Admin** | `/admin/dashboard` | Protected stub (ready for build) |
| Phase 3 | **Trainer** | `/trainer/dashboard` | Protected stub |
| Phase 4 | **Member** | `/member/dashboard` | Protected stub |

#### Phase 1 — Owner Console Highlights
- **Executive Dashboard:** Live KPIs, revenue trend line chart, branch performance comparison, expiring memberships, and actionable alerts.
- **Member & Trainer CRM:** Searchable/filterable directories, full CRUD modals, CSV export, and dedicated profile views with:
  - Quick actions (Edit, Renew Membership, Record Payment).
  - **GitHub-style Activity Contribution Heatmap** (Monthly default with year & 12-month switcher, plus Weekly & Yearly views; tracks *active days* separately from *total visits* across both branches).
  - Weight progress line chart and live logging.
- **10 Live Reports & Analytics Views:** Revenue, Branch Comparison, Attendance, Memberships, Pending Payments, Expenses, Trainer Performance, Salaries, Registrations, and Progress — derived live from database records with daily/weekly/monthly/yearly/custom date and branch filters plus filtered CSV export.
- **Operations & Facility Modules:** Branch Management, Membership Plans, Fingerprint Attendance Monitoring (simulated), Payments & Revenue, Expenses, Trainer Salaries, Equipment, Products & Services, Maintenance Requests, WhatsApp Desk (simulated), Birthday Reminders, and Settings.

---

## Demo Accounts

All accounts use mock authentication persisted locally:

| Role | Email | Password | Scope |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@lmfgym.com` | `Owner@123` | Full access · Kammanahalli & HRBR Layout |
| **Vice Admin** | `admin@lmfgym.com` | `Admin@123` | Kammanahalli branch (Phase 2 stub) |
| **Trainer** | `trainer@lmfgym.com` | `Trainer@123` | Assigned members (Phase 3 stub) |
| **Member** | `member@lmfgym.com` | `Member@123` | Personal dashboard (Phase 4 stub) |

---

## Routes Overview

| Path | Component / Purpose |
| :--- | :--- |
| `/` and `/welcome` | Cinematic Welcome Gate (redirects when authenticated or expired) |
| `/explore` (`/home`) | Public LMF Gym website & Contact Login/Sign Up portal |
| `/login` | Unified role-based login page |
| `/owner/dashboard` | Owner executive overview |
| `/owner/branches` | Branch management (Kammanahalli & HRBR Layout) |
| `/owner/members`, `/owner/members/:id` | Member directory & CRM profile |
| `/owner/trainers`, `/owner/trainers/:id` | Trainer directory & profile |
| `/owner/plans` | Membership plans |
| `/owner/attendance` | Attendance log & simulated biometric devices |
| `/owner/payments` | Payments & revenue tracking |
| `/owner/expenses` | Expense management & category breakdown |
| `/owner/salaries` | Trainer payroll tracking |
| `/owner/equipment` | Equipment inventory & maintenance status |
| `/owner/products` | Products & services catalog |
| `/owner/maintenance` | Facility maintenance requests |
| `/owner/whatsapp` | Simulated WhatsApp messaging desk |
| `/owner/birthdays` | Today & upcoming birthday reminders |
| `/owner/reports` | Multi-filter reports & analytics |
| `/owner/settings` | Owner & portal settings (includes demo data reset) |

---

## Tech Stack

- **Framework:** React 19, Vite 6, TypeScript 5.8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing:** React Router DOM 7
- **Animation:** Framer Motion 12
- **Charts:** Recharts 3
- **Forms & Validation:** React Hook Form 7, Zod 3, `@hookform/resolvers`
- **Icons:** Lucide React

### Brand Palette
- Primary Black: `#0B0B0C`
- Secondary Black / Card Surfaces: `#151517` / `#1C1C1E`
- Primary Red: `#E32636`
- White: `#FFFFFF`
- Muted Grey: `#A0A0A0`

---

## Project Structure

```text
src/
├── assets/images/        # Brand emblems, hero & gallery imagery
├── components/           # Public site sections, Navbar, Footer, GateTransition, Tilt3D
├── data/                 # Public site demo content (branches, trainers, testimonials)
├── gms/
│   ├── components/       # OwnerLayout, ActivityHeatmap, UI primitives
│   ├── config/           # Role & permission config (Phase 2 ready)
│   ├── hooks/            # useBranchScope and shared hooks
│   ├── pages/owner/      # All 18 Owner management pages
│   ├── pages/            # PhasePending stub for Phases 2–4
│   ├── AuthContext.tsx   # Mock auth, signup, and 24h session expiry
│   ├── GmsContext.tsx    # Centralized localStorage-backed state & CRUD
│   ├── ProtectedRoute.tsx
│   ├── activityStats.ts  # Local-timezone heatmap & streak engine
│   ├── seedData.ts       # Connected minimal realistic demo dataset (IST / INR)
│   ├── types.ts
│   └── utils.ts          # INR formatting, DD/MM/YYYY helpers, CSV export
├── hooks/                # Public site scroll/section hooks
├── pages/
│   ├── Welcome.tsx       # Floating cinematic entry screen
│   ├── Home.tsx          # Public landing website (/explore)
│   └── Login.tsx         # Unified portal sign-in (/login)
├── App.tsx               # Route definitions & GateTransitionProvider
├── index.css             # Theme tokens & console styling
└── main.tsx
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

### Resetting Demo Data
Database state and auth sessions are saved under:
- `localStorage['lmf_gms_db_v4']` — centralized gym records
- `localStorage['lmf_gms_session_v1']` — active login session & expiry timestamp

You can reset the database to the clean seed dataset from inside the Owner console (**Settings / Reset Demo Data**) or by clearing those keys in browser DevTools.
