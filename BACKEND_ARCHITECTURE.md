# LMF — Future Backend Architecture Blueprint

This file defines the planned **Node.js + Express + TypeScript + MongoDB Atlas** backend that replaces `GmsContext` (`localStorage`) without changing your frontend UI components or TypeScript models (`src/gms/types.ts`).

> **Current status:** No backend server exists in this repository yet. All frontend features currently run on client-side demo state documented in [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md).

---

## Recommended Stack
- **Runtime:** Node.js + Express + TypeScript
- **Database:** MongoDB Atlas with Mongoose schemas mirroring `src/gms/types.ts`
- **Auth:** `bcrypt` password hashing + short-lived JWT access token + HTTP-only refresh cookie
- **Validation:** Zod request body validation
- **File Storage:** S3 / Cloudinary signed URLs for equipment photos, receipts & consent-gated member progress photos
- **Integrations:** Official WhatsApp Business API, Biometric device webhook/SDK, MediaPipe/FORMFIT SDK, optional LLM API

---

## Suggested Folder Layout (`backend/`)
```text
backend/
├── src/
│   ├── config/          # env.ts, db.ts (MongoDB Atlas connection)
│   ├── middleware/      # requireAuth, requireRole, enforceBranchScope, enforceTrainerScope
│   ├── models/          # Mongoose schemas mirroring src/gms/types.ts
│   ├── routes/          # auth, owner, admin, trainer, member, equipment, approvals
│   ├── services/        # email, whatsapp, pdf, auditLog, notifications
│   ├── controllers/
│   └── server.ts
├── package.json
└── tsconfig.json
```

---

## Core MongoDB Collections (Mirroring `src/gms/types.ts`)

| Collection | Key Scope / Foreign Keys | Notes |
| :--- | :--- | :--- |
| `users` | `role`, `branchId?`, `linkedTrainerId?`, `linkedMemberId?` | Store `passwordHash`, never plaintext |
| `branches` | `id`, `code` | Kammanahalli (`BR-KMN`), HRBR Layout (`BR-HRBR`) |
| `members` | `branchId`, `assignedTrainerId`, `planId` | Unique phone/email index; never duplicate across trainers |
| `trainers` | `branchId`, `status`, `monthlySalary` | Salary hidden from non-authorized roles via projection |
| `attendance` | `memberId`, `branchId`, `date` | Compound index `{ branchId: 1, date: -1 }` |
| `payments` | `memberId`, `branchId`, `receiptNo` | Append-only ledger; reversals via `approvalRequests` |
| `expenses` | `branchId`, `approvalStatus`, `recordedBy` | Server checks `policy.expenseApprovalLimit` |
| `salaries` | `trainerId`, `branchId`, `month` | Read-only for trainers; base salary Owner-locked |
| `equipment` | `branchId`, `categoryId`, `archived` | Soft delete only when linked history exists |
| `equipmentMaintenance` | `equipmentId`, `branchId`, `status`, `cost` | Drives availability & lifetime machine cost |
| `equipmentPurchases` | `equipmentId`, `date`, `totalCost` | Immutable purchase ledger |
| `approvalRequests` | `branchId`, `type`, `status`, `reviewedBy` | Triggers in-app notification on decision |
| `dailyClosings` | `branchId`, `businessDate`, `revision` | Unique `{ branchId, businessDate, revision }` |
| `activityLogs` | `branchId`, `user`, `role`, `recordId` | **Append-only** (no PUT/DELETE routes exposed) |
| `branchTargets` | `branchId`, `month` | Owner-write only; Vice Admin read-only |
| `workoutPlans` | `trainerId`, `memberId`, `isTemplate`, `days[]` | Shared by Phase 3 Trainer & Phase 4 Member |
| `exercises` | `category`, `isCustom`, `createdByTrainerId?` | Central catalog + personal custom exercises |
| `trainingSessions` | `trainerId`, `memberId`, `date`, `startTime` | Server checks overlap & approved leave |
| `fitnessAssessments` | `trainerId`, `memberId`, `date` | Preserved across trainer reassignments |
| `exercisePerformance` | `trainerId`, `memberId`, `exerciseName` | Auto-flags personal records (`isPR`) |
| `groupSessions` | `trainerId`, `branchId`, `maxCapacity` | Server enforces `memberIds.length <= maxCapacity` |
| `trainerTasks` / `trainerLeaves` / `followUps` / `progressReports` / `reassignmentHistory` | `trainerId`, `memberId?`, `branchId` | Full historical preservation |

---

## Essential API Routes & Server-Side Authorization

| Prefix | Allowed Roles | Server Enforcement |
| :--- | :--- | :--- |
| `POST /api/auth/login`, `/signup`, `/refresh`, `/logout` | Public | Rate limit, bcrypt verify, JWT cookie |
| `/api/owner/*` | `owner` | Full multi-branch access, policies, approvals, salaries |
| `/api/admin/*` | `admin` | **Always** inject `req.user.branchId` into Mongo queries; ignore client `branchId` |
| `/api/trainer/*` | `trainer` | **Always** filter by `assignedTrainerId === req.user.linkedTrainerId`; strip payment/revenue fields via Mongoose projection |
| `/api/member/*` (Phase 4) | `member` | **Always** filter by `memberId === req.user.linkedMemberId` |

---

## Migration Checklist (Frontend → Real Backend)
1. Swap `localStorage` reads/writes inside `src/gms/GmsContext.tsx` for `fetch('/api/...')` calls (keep the exact same context method signatures).
2. Move `AuthContext.tsx` to real JWT/session endpoints.
3. Enforce all **branch**, **trainer assignment**, **discount/expense limit**, **double-booking**, **leave conflict**, and **append-only audit log** rules inside Express middleware & controllers.
4. Enable signed file uploads for progress photos (with explicit stored consent), maintenance photos, and expense receipts.
5. Configure daily MongoDB Atlas backups and HTTPS.
