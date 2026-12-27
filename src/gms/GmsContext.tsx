import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { buildSeedDatabase } from './seedData';
import { DEFAULT_EQUIPMENT_CATEGORIES, resolveCategoryId } from './equipmentUtils';
import type {
  ActivityLogRecord,
  AlertThresholds,
  ApprovalPolicy,
  ApprovalRequestRecord,
  AttendanceCorrectionRequest,
  AttendanceRecord,
  BranchId,
  BranchRecord,
  BranchTargetRecord,
  DailyClosingReportRecord,
  EquipmentCategoryRecord,
  EquipmentMaintenanceEntry,
  EquipmentPurchaseEntry,
  EquipmentRecord,
  ExercisePerformanceRecord,
  ExerciseRecord,
  ExerciseSubstitutionRecord,
  ExpenseRecord,
  FitnessAssessmentRecord,
  FollowUpRecord,
  GmsDatabase,
  GroupSessionRecord,
  MaintenanceRequest,
  MemberComplaintRecord,
  MemberGoalRecord,
  MemberQueryRecord,
  MemberQueryResponse,
  MemberRecord,
  MemberTrainingNoteRecord,
  MembershipPlan,
  MembershipRequestRecord,
  MessageRecord,
  NutritionLogRecord,
  OwnerSettingsState,
  PaymentRecord,
  ProductSaleRecord,
  ProductServiceRecord,
  ProgressReportRecord,
  RecoveryRecord,
  SelfGuidedWorkoutLog,
  SelfMeasurementRecord,
  SessionHandoverRecord,
  SupportTicketRecord,
  TrainerAvailabilityStatus,
  TrainerCertificationRecord,
  TrainerCoverageRecord,
  TrainerLeaveRecord,
  TrainerRecord,
  TrainerTaskRecord,
  TrainingPackageRecord,
  TrainingSessionRecord,
  UserAccount,
  WhatsAppMessageLog,
  WorkoutPlanRecord,
} from './types';
import { getInitials, todayIso } from './utils';

const STORAGE_KEY = 'lmf_gms_db_v4';

interface GmsContextValue {
  db: GmsDatabase;
  resetDemoData: () => void;
  // Branches
  addBranch: (branch: Omit<BranchRecord, 'id'>) => void;
  updateBranch: (id: string, patch: Partial<BranchRecord>) => void;
  // Members
  addMember: (m: Omit<MemberRecord, 'id' | 'initials' | 'pendingAmount' | 'paymentStatus'>) => MemberRecord;
  updateMember: (id: string, patch: Partial<MemberRecord>) => void;
  deactivateMember: (id: string) => void;
  // Trainers
  addTrainer: (t: Omit<TrainerRecord, 'id' | 'initials' | 'attendanceRate' | 'rating'>) => void;
  updateTrainer: (id: string, patch: Partial<TrainerRecord>) => void;
  assignMemberTrainer: (memberId: string, trainerId: string | null) => void;
  // Plans
  addPlan: (p: Omit<MembershipPlan, 'id'>) => void;
  updatePlan: (id: string, patch: Partial<MembershipPlan>) => void;
  // Attendance / Devices
  recordCheckIn: (memberId: string, deviceName: string, method?: 'Verified' | 'Manual') => void;
  syncDevice: (deviceId: string) => void;
  // Payments
  addPayment: (p: Omit<PaymentRecord, 'id' | 'receiptNo'>) => void;
  // Membership Renewal (atomic member update + payment log)
  renewMembership: (input: {
    memberId: string;
    planId: string;
    startDate: string;
    amountPaid: number;
    method: PaymentRecord['method'];
  }) => void;
  // Progress Tracking
  addProgressRecord: (memberId: string, weightKg: number, note: string) => void;
  // Expenses
  addExpense: (e: Omit<ExpenseRecord, 'id'>) => void;
  deleteExpense: (id: string) => void;
  // Salaries
  paySalary: (salaryId: string, amount: number) => void;
  // Equipment & Categories & Maintenance/Purchase History
  addEquipment: (eq: Omit<EquipmentRecord, 'id'>, purchaseMeta?: { vendor?: string; invoiceNo?: string }) => EquipmentRecord;
  updateEquipment: (id: string, patch: Partial<EquipmentRecord>) => void;
  deleteOrArchiveEquipment: (id: string) => { mode: 'archived' | 'deleted' };
  restoreEquipment: (id: string) => void;
  addEquipmentCategory: (cat: Omit<EquipmentCategoryRecord, 'id'>) => EquipmentCategoryRecord;
  addEquipmentMaintenance: (entry: Omit<EquipmentMaintenanceEntry, 'id'>) => void;
  updateEquipmentMaintenance: (id: string, patch: Partial<EquipmentMaintenanceEntry>) => void;
  addEquipmentPurchase: (entry: Omit<EquipmentPurchaseEntry, 'id' | 'totalCost'>) => void;
  // Products & Services
  addProduct: (ps: Omit<ProductServiceRecord, 'id'>) => void;
  updateProduct: (id: string, patch: Partial<ProductServiceRecord>) => void;
  recordProductSale: (sale: Omit<ProductSaleRecord, 'id' | 'totalAmount'>) => void;
  // Maintenance
  addMaintenance: (m: Omit<MaintenanceRequest, 'id'>) => void;
  updateMaintenance: (id: string, patch: Partial<MaintenanceRequest>) => void;
  // Phase 2: Approvals, Daily Closings, Activity Logs, Targets & Policies
  logActivity: (entry: Omit<ActivityLogRecord, 'id' | 'timestamp'>) => void;
  submitApprovalRequest: (req: Omit<ApprovalRequestRecord, 'id' | 'submittedAt' | 'status'>) => ApprovalRequestRecord;
  reviewApprovalRequest: (
    id: string,
    decision: 'Approved' | 'Rejected',
    reviewerName: string,
    reviewNote?: string
  ) => void;
  submitDailyClosing: (report: Omit<DailyClosingReportRecord, 'id' | 'submittedAt' | 'status'>) => { ok: boolean; error?: string };
  acknowledgeDailyClosing: (id: string, ownerName: string) => void;
  saveBranchTarget: (target: BranchTargetRecord) => void;
  updateApprovalPolicy: (policy: Partial<ApprovalPolicy>) => void;
  addNotification: (n: { roleScope: UserAccount['role'] | 'all'; branchId?: string; title: string; body: string }) => void;
  markNotificationRead: (id: string) => void;
  adjustSalaryBonusDeduction: (salaryId: string, bonus: number, deduction: number) => void;
  recordManualAttendance: (input: {
    memberId: string;
    branchId: string;
    date: string;
    checkInTime: string;
    reason: string;
    actorName: string;
    actorRole: UserAccount['role'];
  }) => void;
  // WhatsApp (simulated)
  logWhatsApp: (w: Omit<WhatsAppMessageLog, 'id' | 'sentAt' | 'status'>) => void;
  // Auth demo signup (creates centralized member + user account)
  registerMemberAccount: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    branchId: BranchId;
  }) => { ok: true; user: UserAccount } | { ok: false; error: string };
  // Phase 3: Trainer Workspace actions
  saveWorkoutPlan: (plan: Omit<WorkoutPlanRecord, 'id' | 'updatedAt'> & { id?: string }) => WorkoutPlanRecord;
  deleteWorkoutPlan: (id: string) => void;
  addExercise: (ex: Omit<ExerciseRecord, 'id'>) => ExerciseRecord;
  saveTrainingSession: (s: Omit<TrainingSessionRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => { ok: boolean; error?: string };
  addFitnessAssessment: (a: Omit<FitnessAssessmentRecord, 'id'>) => void;
  addExercisePerformance: (p: Omit<ExercisePerformanceRecord, 'id'>) => void;
  saveGroupSession: (g: Omit<GroupSessionRecord, 'id'> & { id?: string }) => void;
  saveTrainerTask: (t: Omit<TrainerTaskRecord, 'id'> & { id?: string }) => void;
  requestScheduleChange: (trainerId: string, note: string) => void;
  submitLeaveRequest: (l: Omit<TrainerLeaveRecord, 'id' | 'status' | 'submittedAt'>) => void;
  reviewLeaveRequest: (id: string, status: 'Approved' | 'Rejected', reviewerName: string) => void;
  saveFollowUp: (f: Omit<FollowUpRecord, 'id' | 'createdAt'> & { id?: string }) => void;
  sendTrainerMessage: (m: Omit<MessageRecord, 'id' | 'sentAt'>) => void;
  saveProgressReport: (r: Omit<ProgressReportRecord, 'id' | 'createdAt'> & { id?: string }) => void;
  addProgressPhoto: (memberId: string, weightKg: number, note: string, photoUrl?: string, consentGiven?: boolean) => void;
  // Phase 3 Advanced Trainer actions
  saveMemberGoal: (goal: Omit<MemberGoalRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  addExerciseSubstitution: (sub: Omit<ExerciseSubstitutionRecord, 'id' | 'date'>, newExerciseName: string) => void;
  regenerateWorkoutQr: (planId: string) => string;
  restoreWorkoutVersion: (planId: string, versionId: string, trainerId: string) => void;
  addRecoveryRecord: (rec: Omit<RecoveryRecord, 'id'>) => void;
  toggleKnowledgeBookmark: (resourceId: string, trainerId: string) => void;
  saveMemberTrainingNote: (note: Omit<MemberTrainingNoteRecord, 'id' | 'updatedAt' | 'history'> & { id?: string }) => void;
  addTrainerCertification: (cert: Omit<TrainerCertificationRecord, 'id' | 'status'>) => void;
  verifyTrainerCertification: (certId: string, status: 'Verified' | 'Rejected', verifierName: string) => void;
  updateAlertThresholds: (patch: Partial<AlertThresholds>) => void;
  // Cross-Trainer Coordination, Coverage, Handovers & Queries
  updateTrainerAvailability: (trainerId: string, status: TrainerAvailabilityStatus) => void;
  createCoverageRequest: (cov: Omit<TrainerCoverageRecord, 'id' | 'createdAt'>) => void;
  assignCoverageTrainer: (coverageId: string, replacementTrainerId: string, approverName: string) => { ok: boolean; error?: string };
  updateCoverageStatus: (coverageId: string, status: TrainerCoverageRecord['status'], actorName: string) => void;
  saveSessionHandover: (ho: Omit<SessionHandoverRecord, 'id' | 'date'> & { id?: string }) => void;
  updateHandoverStatus: (handoverId: string, status: SessionHandoverRecord['status'], actorName: string) => void;
  createMemberQuery: (q: Omit<MemberQueryRecord, 'id' | 'responses' | 'createdAt' | 'updatedAt' | 'status'>) => void;
  addMemberQueryResponse: (queryId: string, resp: Omit<MemberQueryResponse, 'id' | 'createdAt'>) => void;
  updateMemberQueryStatus: (queryId: string, status: MemberQueryRecord['status'], resolutionNote?: string, escalate?: boolean) => void;
  addMemberComplaint: (c: Omit<MemberComplaintRecord, 'id' | 'submittedAt'>) => void;
  // Phase 4 Member Self-Service actions
  saveSelfGuidedWorkout: (log: Omit<SelfGuidedWorkoutLog, 'id'>) => void;
  addSelfMeasurement: (rec: Omit<SelfMeasurementRecord, 'id' | 'source'>) => void;
  toggleSavedExercise: (memberId: string, exerciseId: string) => void;
  addNutritionLog: (log: Omit<NutritionLogRecord, 'id'>) => void;
  toggleNutritionShare: (logId: string) => void;
  updateWaterIntake: (memberId: string, date: string, liters: number) => void;
  submitAttendanceCorrection: (req: Omit<AttendanceCorrectionRequest, 'id' | 'status' | 'submittedAt'>) => void;
  submitMembershipRequest: (req: Omit<MembershipRequestRecord, 'id' | 'status' | 'submittedAt'>) => void;
  createSupportTicket: (t: Omit<SupportTicketRecord, 'id' | 'status' | 'responses' | 'createdAt' | 'updatedAt'>) => void;
  setProgressPhotoConsent: (memberId: string, consent: boolean) => void;
  // Settings
  updateSettings: (patch: Partial<OwnerSettingsState>) => void;
}

const GmsContext = createContext<GmsContextValue | null>(null);

function hydrateEquipmentData(parsed: GmsDatabase): GmsDatabase {
  const categories =
    parsed.equipmentCategories && parsed.equipmentCategories.length > 0
      ? parsed.equipmentCategories
      : DEFAULT_EQUIPMENT_CATEGORIES;

  const equipment = (parsed.equipment ?? []).map((eq) => ({
    ...eq,
    categoryId: resolveCategoryId(eq, categories),
    brand: eq.brand ?? 'Commercial Grade',
    quantity: eq.quantity ?? 1,
    purchaseCost: eq.purchaseCost ?? 0,
    warranty: eq.warranty ?? 'Standard warranty',
  }));

  const hasMaint = Array.isArray(parsed.equipmentMaintenanceHistory);
  const hasPurch = Array.isArray(parsed.equipmentPurchaseHistory);
  const seed = buildSeedDatabase();

  return {
    ...parsed,
    equipmentCategories: categories,
    equipment,
    equipmentMaintenanceHistory: hasMaint
      ? parsed.equipmentMaintenanceHistory
      : seed.equipmentMaintenanceHistory?.filter((m) =>
          equipment.some((e) => e.id === m.equipmentId)
        ) ?? [],
    equipmentPurchaseHistory: hasPurch
      ? parsed.equipmentPurchaseHistory
      : seed.equipmentPurchaseHistory?.filter((p) =>
          equipment.some((e) => e.id === p.equipmentId)
        ) ?? [],
    productSales: Array.isArray(parsed.productSales) ? parsed.productSales : seed.productSales ?? [],
    approvalRequests: Array.isArray(parsed.approvalRequests)
      ? parsed.approvalRequests
      : seed.approvalRequests ?? [],
    dailyClosings: Array.isArray(parsed.dailyClosings) ? parsed.dailyClosings : seed.dailyClosings ?? [],
    activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : seed.activityLogs ?? [],
    branchTargets: Array.isArray(parsed.branchTargets) ? parsed.branchTargets : seed.branchTargets ?? [],
    exercises: Array.isArray(parsed.exercises) ? parsed.exercises : seed.exercises ?? [],
    trainingSessions: Array.isArray(parsed.trainingSessions) ? parsed.trainingSessions : seed.trainingSessions ?? [],
    fitnessAssessments: Array.isArray(parsed.fitnessAssessments) ? parsed.fitnessAssessments : seed.fitnessAssessments ?? [],
    exercisePerformance: Array.isArray(parsed.exercisePerformance) ? parsed.exercisePerformance : seed.exercisePerformance ?? [],
    groupSessions: Array.isArray(parsed.groupSessions) ? parsed.groupSessions : seed.groupSessions ?? [],
    trainerTasks: Array.isArray(parsed.trainerTasks) ? parsed.trainerTasks : seed.trainerTasks ?? [],
    trainerSchedules: Array.isArray(parsed.trainerSchedules) ? parsed.trainerSchedules : seed.trainerSchedules ?? [],
    trainerLeaves: Array.isArray(parsed.trainerLeaves) ? parsed.trainerLeaves : seed.trainerLeaves ?? [],
    followUps: Array.isArray(parsed.followUps) ? parsed.followUps : seed.followUps ?? [],
    progressReports: Array.isArray(parsed.progressReports) ? parsed.progressReports : seed.progressReports ?? [],
    reassignmentHistory: Array.isArray(parsed.reassignmentHistory) ? parsed.reassignmentHistory : [],
    memberGoals: Array.isArray(parsed.memberGoals) ? parsed.memberGoals : seed.memberGoals ?? [],
    trainingPackages: Array.isArray(parsed.trainingPackages) ? parsed.trainingPackages : seed.trainingPackages ?? [],
    workoutPlanVersions: Array.isArray(parsed.workoutPlanVersions) ? parsed.workoutPlanVersions : seed.workoutPlanVersions ?? [],
    exerciseSubstitutions: Array.isArray(parsed.exerciseSubstitutions) ? parsed.exerciseSubstitutions : seed.exerciseSubstitutions ?? [],
    recoveryRecords: Array.isArray(parsed.recoveryRecords) ? parsed.recoveryRecords : seed.recoveryRecords ?? [],
    knowledgeResources: Array.isArray(parsed.knowledgeResources) ? parsed.knowledgeResources : seed.knowledgeResources ?? [],
    memberFeedback: Array.isArray(parsed.memberFeedback) ? parsed.memberFeedback : seed.memberFeedback ?? [],
    memberTrainingNotes: Array.isArray(parsed.memberTrainingNotes) ? parsed.memberTrainingNotes : seed.memberTrainingNotes ?? [],
    trainerCertifications: Array.isArray(parsed.trainerCertifications) ? parsed.trainerCertifications : seed.trainerCertifications ?? [],
    alertThresholds: parsed.alertThresholds ?? seed.alertThresholds ?? { noAttendanceDays: 3, assessmentStaleDays: 30, ptLowRemaining: 3 },
    trainerCoverages: Array.isArray(parsed.trainerCoverages) ? parsed.trainerCoverages : seed.trainerCoverages ?? [],
    sessionHandovers: Array.isArray(parsed.sessionHandovers) ? parsed.sessionHandovers : seed.sessionHandovers ?? [],
    memberQueries: Array.isArray(parsed.memberQueries) ? parsed.memberQueries : seed.memberQueries ?? [],
    memberComplaints: Array.isArray(parsed.memberComplaints) ? parsed.memberComplaints : seed.memberComplaints ?? [],
    selfGuidedWorkouts: Array.isArray(parsed.selfGuidedWorkouts) ? parsed.selfGuidedWorkouts : seed.selfGuidedWorkouts ?? [],
    selfMeasurements: Array.isArray(parsed.selfMeasurements) ? parsed.selfMeasurements : seed.selfMeasurements ?? [],
    dietPlans: Array.isArray(parsed.dietPlans) ? parsed.dietPlans : seed.dietPlans ?? [],
    nutritionLogs: Array.isArray(parsed.nutritionLogs) ? parsed.nutritionLogs : seed.nutritionLogs ?? [],
    waterIntakeLogs: Array.isArray(parsed.waterIntakeLogs) ? parsed.waterIntakeLogs : seed.waterIntakeLogs ?? [],
    attendanceCorrections: Array.isArray(parsed.attendanceCorrections) ? parsed.attendanceCorrections : seed.attendanceCorrections ?? [],
    membershipRequests: Array.isArray(parsed.membershipRequests) ? parsed.membershipRequests : seed.membershipRequests ?? [],
    supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : seed.supportTickets ?? [],
    savedExerciseIds: parsed.savedExerciseIds ?? seed.savedExerciseIds ?? {},
    progressPhotoConsent: parsed.progressPhotoConsent ?? seed.progressPhotoConsent ?? {},
    settings: {
      ...parsed.settings,
      policy: parsed.settings?.policy ?? seed.settings.policy,
    },
  };
}

function loadInitialDb(): GmsDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GmsDatabase;
      if (parsed && Array.isArray(parsed.members) && parsed.members.length >= 1) {
        return hydrateEquipmentData(parsed);
      }
    }
  } catch {
    // Fallback to clean seed
  }
  return buildSeedDatabase();
}

export function GmsProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<GmsDatabase>(loadInitialDb);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [db]);

  const resetDemoData = () => {
    const fresh = buildSeedDatabase();
    setDb(fresh);
  };

  const addBranch: GmsContextValue['addBranch'] = (branch) => {
    setDb((prev) => ({
      ...prev,
      branches: [...prev.branches, { ...branch, id: `BR-${Date.now().toString().slice(-4)}` }],
    }));
  };

  const updateBranch: GmsContextValue['updateBranch'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      branches: prev.branches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const addMember: GmsContextValue['addMember'] = (input) => {
    const code = input.branchId === 'BR-KMN' ? 'KMN' : 'HRB';
    const maxNum = db.members.reduce((max, m) => {
      const n = Number(m.id.split('-').pop());
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);
    const nextNum = maxNum + 1;
    const pendingAmount = Math.max(0, input.planAmount - input.amountPaid);
    const paymentStatus =
      pendingAmount === 0 ? 'Paid' : input.amountPaid > 0 ? 'Partial' : 'Pending';
    const created: MemberRecord = {
      ...input,
      id: `LMF-${code}-${nextNum}`,
      initials: getInitials(input.fullName),
      pendingAmount,
      paymentStatus,
    };
    setDb((prev) => ({ ...prev, members: [created, ...prev.members] }));
    return created;
  };

  const updateMember: GmsContextValue['updateMember'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id !== id) return m;
        const merged = { ...m, ...patch };
        if (patch.fullName) merged.initials = getInitials(patch.fullName);
        if (patch.planAmount !== undefined || patch.amountPaid !== undefined) {
          merged.pendingAmount = Math.max(0, merged.planAmount - merged.amountPaid);
          merged.paymentStatus =
            merged.pendingAmount === 0 ? 'Paid' : merged.amountPaid > 0 ? 'Partial' : 'Pending';
        }
        return merged;
      }),
    }));
  };

  const deactivateMember: GmsContextValue['deactivateMember'] = (id) => {
    updateMember(id, { status: 'Inactive' });
  };

  const addTrainer: GmsContextValue['addTrainer'] = (t) => {
    setDb((prev) => ({
      ...prev,
      trainers: [
        ...prev.trainers,
        {
          ...t,
          id: `TR-${prev.trainers.length + 301}`,
          initials: getInitials(t.name),
          attendanceRate: 95,
          rating: 4.7,
        },
      ],
    }));
  };

  const updateTrainer: GmsContextValue['updateTrainer'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === id ? { ...t, ...patch, initials: patch.name ? getInitials(patch.name) : t.initials } : t
      ),
    }));
  };

  const assignMemberTrainer: GmsContextValue['assignMemberTrainer'] = (memberId, trainerId) => {
    setDb((prev) => {
      const m = prev.members.find((x) => x.id === memberId);
      if (!m || m.assignedTrainerId === trainerId) return prev;
      return {
        ...prev,
        members: prev.members.map((x) =>
          x.id === memberId ? { ...x, assignedTrainerId: trainerId } : x
        ),
        reassignmentHistory: [
          {
            id: `REASG-${Date.now().toString().slice(-6)}`,
            memberId,
            fromTrainerId: m.assignedTrainerId,
            toTrainerId: trainerId,
            branchId: m.branchId,
            date: todayIso(),
            note: 'Member reassigned — workout, assessment & session history preserved.',
          },
          ...(prev.reassignmentHistory ?? []),
        ],
      };
    });
  };

  const addPlan: GmsContextValue['addPlan'] = (p) => {
    setDb((prev) => ({
      ...prev,
      plans: [...prev.plans, { ...p, id: `PLAN-${Date.now().toString().slice(-4)}` }],
    }));
  };

  const updatePlan: GmsContextValue['updatePlan'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const recordCheckIn: GmsContextValue['recordCheckIn'] = (memberId, deviceName, method = 'Verified') => {
    setDb((prev) => {
      const m = prev.members.find((x) => x.id === memberId);
      if (!m) return prev;
      const now = new Date();
      const rec: AttendanceRecord = {
        id: `ATT-${Date.now().toString().slice(-6)}`,
        memberId: m.id,
        memberName: m.fullName,
        branchId: m.branchId,
        date: todayIso(),
        checkInTime: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
        device: deviceName,
        verificationStatus: method,
      };
      return {
        ...prev,
        attendance: [rec, ...prev.attendance],
        members: prev.members.map((x) =>
          x.id === m.id ? { ...x, totalVisits: x.totalVisits + 1, lastVisitDate: todayIso() } : x
        ),
        devices: prev.devices.map((d) =>
          d.name === deviceName
            ? { ...d, scansToday: d.scansToday + 1, lastSync: now.toISOString() }
            : d
        ),
      };
    });
  };

  const syncDevice: GmsContextValue['syncDevice'] = (deviceId) => {
    setDb((prev) => ({
      ...prev,
      devices: prev.devices.map((d) =>
        d.id === deviceId ? { ...d, status: 'Online', lastSync: new Date().toISOString() } : d
      ),
    }));
  };

  const addPayment: GmsContextValue['addPayment'] = (p) => {
    setDb((prev) => {
      const id = `PAY-${Date.now().toString().slice(-5)}`;
      const receiptNo = `LMF/${new Date().getFullYear()}/${String(prev.payments.length + 1).padStart(3, '0')}`;
      const newPay: PaymentRecord = { ...p, id, receiptNo };
      const updatedMembers = prev.members.map((m) => {
        if (m.id !== p.memberId) return m;
        if (p.type === 'Refund') {
          const nextPaid = Math.max(0, m.amountPaid - p.amount);
          return {
            ...m,
            amountPaid: nextPaid,
            paymentStatus: (nextPaid === 0 ? 'Refunded' : m.paymentStatus) as MemberRecord['paymentStatus'],
          };
        }
        const paid = m.amountPaid + p.amount;
        const pending = Math.max(0, m.planAmount - paid);
        return {
          ...m,
          amountPaid: paid,
          pendingAmount: pending,
          paymentStatus: (pending === 0 ? 'Paid' : 'Partial') as MemberRecord['paymentStatus'],
        };
      });
      return { ...prev, payments: [newPay, ...prev.payments], members: updatedMembers };
    });
  };

  const renewMembership: GmsContextValue['renewMembership'] = ({
    memberId,
    planId,
    startDate,
    amountPaid,
    method,
  }) => {
    setDb((prev) => {
      const member = prev.members.find((m) => m.id === memberId);
      const plan = prev.plans.find((pl) => pl.id === planId);
      if (!member || !plan) return prev;
      const exp = new Date(`${startDate}T00:00:00`);
      exp.setMonth(exp.getMonth() + plan.durationMonths);
      const expiryDate = `${exp.getFullYear()}-${String(exp.getMonth() + 1).padStart(2, '0')}-${String(exp.getDate()).padStart(2, '0')}`;
      const safePaid = Math.max(0, Math.min(plan.price, amountPaid));
      const pending = Math.max(0, plan.price - safePaid);
      const payStatus: MemberRecord['paymentStatus'] =
        pending === 0 ? 'Paid' : safePaid > 0 ? 'Partial' : 'Pending';

      const updatedMembers = prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              planId: plan.id,
              planStartDate: startDate,
              expiryDate,
              status: 'Active' as MemberRecord['status'],
              planAmount: plan.price,
              amountPaid: safePaid,
              pendingAmount: pending,
              paymentStatus: payStatus,
            }
          : m
      );

      const newPayments =
        safePaid > 0
          ? [
              {
                id: `PAY-${Date.now().toString().slice(-5)}`,
                receiptNo: `LMF/${new Date().getFullYear()}/${String(prev.payments.length + 1).padStart(3, '0')}`,
                memberId: member.id,
                memberName: member.fullName,
                branchId: member.branchId,
                date: startDate,
                amount: safePaid,
                type: 'Renewal' as PaymentRecord['type'],
                method,
                status: payStatus,
                notes: `Renewed to ${plan.name}`,
              },
              ...prev.payments,
            ]
          : prev.payments;

      return { ...prev, members: updatedMembers, payments: newPayments };
    });
  };

  const addProgressRecord: GmsContextValue['addProgressRecord'] = (memberId, weightKg, note) => {
    const today = todayIso();
    setDb((prev) => ({
      ...prev,
      progressRecords: [
        ...prev.progressRecords,
        {
          id: `PRG-${Date.now().toString().slice(-6)}`,
          memberId,
          date: today,
          weightKg,
          note: note.trim() || 'Logged weight check-in',
        },
      ],
      members: prev.members.map((m) => (m.id === memberId ? { ...m, weightKg } : m)),
    }));
  };

  const addExpense: GmsContextValue['addExpense'] = (e) => {
    setDb((prev) => ({
      ...prev,
      expenses: [{ ...e, id: `EXP-${Date.now().toString().slice(-5)}` }, ...prev.expenses],
    }));
  };

  const deleteExpense: GmsContextValue['deleteExpense'] = (id) => {
    setDb((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  const paySalary: GmsContextValue['paySalary'] = (salaryId, amount) => {
    setDb((prev) => ({
      ...prev,
      salaries: prev.salaries.map((s) => {
        if (s.id !== salaryId) return s;
        const nextPaid = Math.min(s.monthlySalary, s.paidAmount + amount);
        const pending = Math.max(0, s.monthlySalary - nextPaid);
        return {
          ...s,
          paidAmount: nextPaid,
          pendingAmount: pending,
          paymentDate: todayIso(),
          status: pending === 0 ? 'Paid' : 'Partial',
        };
      }),
    }));
  };

  const addEquipment: GmsContextValue['addEquipment'] = (eq, purchaseMeta) => {
    const maxNum = db.equipment.reduce((max, item) => {
      const n = Number(item.id.split('-').pop());
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const id = `EQ-${String(maxNum + 1).padStart(3, '0')}`;
    const qty = Math.max(1, eq.quantity ?? 1);
    const unitCost = Math.max(0, eq.purchaseCost ?? 0);
    const created: EquipmentRecord = { ...eq, id, quantity: qty, purchaseCost: unitCost };
    const purchaseEntry: EquipmentPurchaseEntry | null =
      unitCost > 0
        ? {
            id: `EPH-${Date.now().toString().slice(-6)}`,
            equipmentId: id,
            date: eq.purchaseDate || todayIso(),
            quantity: qty,
            unitCost,
            totalCost: qty * unitCost,
            vendor: purchaseMeta?.vendor?.trim() || eq.brand?.trim() || 'Authorized Supplier',
            invoiceNo: purchaseMeta?.invoiceNo?.trim() || undefined,
            notes: 'Initial purchase entry',
          }
        : null;

    setDb((prev) => ({
      ...prev,
      equipment: [created, ...prev.equipment],
      equipmentPurchaseHistory: purchaseEntry
        ? [purchaseEntry, ...(prev.equipmentPurchaseHistory ?? [])]
        : prev.equipmentPurchaseHistory ?? [],
    }));
    return created;
  };

  const updateEquipment: GmsContextValue['updateEquipment'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const deleteOrArchiveEquipment: GmsContextValue['deleteOrArchiveEquipment'] = (id) => {
    const hasHistory =
      (db.equipmentMaintenanceHistory ?? []).some((m) => m.equipmentId === id) ||
      (db.equipmentPurchaseHistory ?? []).some((p) => p.equipmentId === id);

    if (hasHistory) {
      setDb((prev) => ({
        ...prev,
        equipment: prev.equipment.map((e) =>
          e.id === id ? { ...e, archived: true, retired: true, archivedAt: todayIso() } : e
        ),
      }));
      return { mode: 'archived' };
    }

    setDb((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((e) => e.id !== id),
    }));
    return { mode: 'deleted' };
  };

  const restoreEquipment: GmsContextValue['restoreEquipment'] = (id) => {
    setDb((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) =>
        e.id === id ? { ...e, archived: false, retired: false, archivedAt: undefined } : e
      ),
    }));
  };

  const addEquipmentCategory: GmsContextValue['addEquipmentCategory'] = (cat) => {
    const created: EquipmentCategoryRecord = {
      ...cat,
      id: `CAT-${Date.now().toString().slice(-5)}`,
      isCustom: true,
    };
    setDb((prev) => ({
      ...prev,
      equipmentCategories: [...(prev.equipmentCategories ?? DEFAULT_EQUIPMENT_CATEGORIES), created],
    }));
    return created;
  };

  const addEquipmentMaintenance: GmsContextValue['addEquipmentMaintenance'] = (entry) => {
    const newEntry: EquipmentMaintenanceEntry = {
      ...entry,
      id: `EMH-${Date.now().toString().slice(-6)}`,
      unitsAffected: Math.max(1, entry.unitsAffected || 1),
      cost: Math.max(0, entry.cost || 0),
    };
    setDb((prev) => ({
      ...prev,
      equipmentMaintenanceHistory: [newEntry, ...(prev.equipmentMaintenanceHistory ?? [])],
      equipment: prev.equipment.map((e) => {
        if (e.id !== entry.equipmentId) return e;
        return {
          ...e,
          lastMaintenance: entry.date,
          issues: entry.status === 'Resolved' ? e.issues : entry.issue,
          condition: entry.status === 'Resolved' ? e.condition : 'Needs Service',
        };
      }),
    }));
  };

  const updateEquipmentMaintenance: GmsContextValue['updateEquipmentMaintenance'] = (id, patch) => {
    setDb((prev) => {
      const nextHistory = (prev.equipmentMaintenanceHistory ?? []).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      );
      const target = nextHistory.find((m) => m.id === id);
      const nextEquipment = target
        ? prev.equipment.map((e) => {
            if (e.id !== target.equipmentId) return e;
            const stillOpen = nextHistory.some(
              (m) => m.equipmentId === e.id && m.status !== 'Resolved'
            );
            return {
              ...e,
              lastMaintenance: patch.resolutionDate ?? e.lastMaintenance,
              issues: stillOpen ? e.issues : 'None',
              condition: !stillOpen && e.condition === 'Needs Service' ? 'Good' : e.condition,
            };
          })
        : prev.equipment;
      return {
        ...prev,
        equipmentMaintenanceHistory: nextHistory,
        equipment: nextEquipment,
      };
    });
  };

  const addEquipmentPurchase: GmsContextValue['addEquipmentPurchase'] = (entry) => {
    const qty = Math.max(1, entry.quantity || 1);
    const unitCost = Math.max(0, entry.unitCost || 0);
    const created: EquipmentPurchaseEntry = {
      ...entry,
      id: `EPH-${Date.now().toString().slice(-6)}`,
      quantity: qty,
      unitCost,
      totalCost: qty * unitCost,
    };
    setDb((prev) => ({
      ...prev,
      equipmentPurchaseHistory: [created, ...(prev.equipmentPurchaseHistory ?? [])],
      equipment: prev.equipment.map((e) =>
        e.id === entry.equipmentId
          ? {
              ...e,
              quantity: (e.quantity ?? 0) + qty,
              purchaseCost: unitCost,
              purchaseDate: entry.date,
            }
          : e
      ),
    }));
  };

  const addProduct: GmsContextValue['addProduct'] = (ps) => {
    setDb((prev) => ({
      ...prev,
      products: [{ ...ps, id: `PS-${String(prev.products.length + 1).padStart(2, '0')}` }, ...prev.products],
    }));
  };

  const updateProduct: GmsContextValue['updateProduct'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const recordProductSale: GmsContextValue['recordProductSale'] = (sale) => {
    const qty = Math.max(1, sale.quantity || 1);
    const totalAmount = qty * Math.max(0, sale.unitPrice || 0);
    const id = `SALE-${Date.now().toString().slice(-6)}`;
    const created: ProductSaleRecord = { ...sale, id, quantity: qty, totalAmount };
    setDb((prev) => ({
      ...prev,
      productSales: [created, ...(prev.productSales ?? [])],
      products: prev.products.map((p) => {
        if (p.id !== sale.productId || p.kind !== 'Product') return p;
        const currentStock = p.stockQty ?? (parseInt(p.stockOrDuration, 10) || 0);
        const nextStock = Math.max(0, currentStock - qty);
        return { ...p, stockQty: nextStock, stockOrDuration: `${nextStock} units` };
      }),
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: sale.recordedBy,
          role: 'admin',
          branchId: sale.branchId,
          action: 'Product Sale',
          recordId: id,
          summary: `Sold ${qty}× ${sale.productName} for ₹${totalAmount.toLocaleString('en-IN')}.`,
        },
        ...(prev.activityLogs ?? []),
      ],
    }));
  };

  const addMaintenance: GmsContextValue['addMaintenance'] = (m) => {
    setDb((prev) => ({
      ...prev,
      maintenance: [{ ...m, id: `MNT-${prev.maintenance.length + 101}` }, ...prev.maintenance],
    }));
  };

  const updateMaintenance: GmsContextValue['updateMaintenance'] = (id, patch) => {
    setDb((prev) => ({
      ...prev,
      maintenance: prev.maintenance.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const logActivity: GmsContextValue['logActivity'] = (entry) => {
    const rec: ActivityLogRecord = {
      ...entry,
      id: `LOG-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
      timestamp: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      activityLogs: [rec, ...(prev.activityLogs ?? [])],
    }));
  };

  const addNotification: GmsContextValue['addNotification'] = (n) => {
    setDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
          roleScope: n.roleScope,
          branchId: n.branchId,
          title: n.title,
          body: n.body,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const markNotificationRead: GmsContextValue['markNotificationRead'] = (id) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const submitApprovalRequest: GmsContextValue['submitApprovalRequest'] = (req) => {
    const id = `APR-${Date.now().toString().slice(-5)}`;
    const created: ApprovalRequestRecord = {
      ...req,
      id,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    };
    setDb((prev) => ({
      ...prev,
      approvalRequests: [created, ...(prev.approvalRequests ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'owner',
          branchId: req.branchId,
          title: `Approval Needed: ${req.type}`,
          body: `${req.requestedBy} requested ${req.amount ? `₹${req.amount.toLocaleString('en-IN')} · ` : ''}${req.description}`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: req.requestedBy,
          role: req.requestedByRole,
          branchId: req.branchId,
          action: 'Approval Request Submitted',
          recordId: id,
          summary: `${req.type}: ${req.description}`,
        },
        ...(prev.activityLogs ?? []),
      ],
    }));
    return created;
  };

  const reviewApprovalRequest: GmsContextValue['reviewApprovalRequest'] = (
    id,
    decision,
    reviewerName,
    reviewNote
  ) => {
    setDb((prev) => {
      const target = (prev.approvalRequests ?? []).find((r) => r.id === id);
      if (!target) return prev;
      const nowIso = new Date().toISOString();
      const nextRequests = (prev.approvalRequests ?? []).map((r) =>
        r.id === id
          ? { ...r, status: decision, reviewedBy: reviewerName, reviewedAt: nowIso, reviewNote }
          : r
      );
      // Sync linked expense approval status if present
      const nextExpenses =
        target.type === 'Expense Over Limit' && target.recordId
          ? prev.expenses.map((ex) =>
              ex.id === target.recordId ? { ...ex, approvalStatus: decision } : ex
            )
          : prev.expenses;

      // Notify Vice Admin immediately (in-app approval notification)
      const notif = {
        id: `N-${Date.now().toString().slice(-6)}`,
        roleScope: 'admin' as const,
        branchId: target.branchId,
        title: `Request ${decision}: ${target.type}`,
        body: `${reviewerName} ${decision.toLowerCase()} ${target.id}${reviewNote ? ` — "${reviewNote}"` : ''}.`,
        date: todayIso(),
        read: false,
      };
      const log: ActivityLogRecord = {
        id: `LOG-${Date.now().toString().slice(-6)}`,
        timestamp: nowIso,
        user: reviewerName,
        role: 'owner',
        branchId: target.branchId,
        action: `Approval ${decision}`,
        recordId: target.id,
        summary: `${decision} ${target.type}${reviewNote ? ` (${reviewNote})` : ''}`,
      };
      return {
        ...prev,
        approvalRequests: nextRequests,
        expenses: nextExpenses,
        notifications: [notif, ...prev.notifications],
        activityLogs: [log, ...(prev.activityLogs ?? [])],
      };
    });
  };

  const submitDailyClosing: GmsContextValue['submitDailyClosing'] = (report) => {
    const existing = (db.dailyClosings ?? []).filter(
      (c) => c.branchId === report.branchId && c.businessDate === report.businessDate
    );
    if (existing.length > 0 && !report.revisionReason?.trim()) {
      return {
        ok: false,
        error:
          'A daily closing report already exists for this branch and date. Enter a revision reason to submit a revised report.',
      };
    }
    const id = `DCR-${Date.now().toString().slice(-5)}`;
    const nextRevision = existing.length + 1;
    const created: DailyClosingReportRecord = {
      ...report,
      id,
      revision: nextRevision,
      submittedAt: new Date().toISOString(),
      status: 'Submitted',
    };
    setDb((prev) => ({
      ...prev,
      dailyClosings: [created, ...(prev.dailyClosings ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'owner',
          branchId: report.branchId,
          title: `Daily Closing Submitted (Rev ${nextRevision})`,
          body: `${report.submittedBy} closed ${report.businessDate} · Variance ₹${report.discrepancy.toLocaleString('en-IN')}.`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: report.submittedBy,
          role: 'admin',
          branchId: report.branchId,
          action: nextRevision > 1 ? 'Daily Closing Revised' : 'Daily Closing Submitted',
          recordId: id,
          summary: `${report.businessDate} (Rev ${nextRevision}) · Variance ₹${report.discrepancy.toLocaleString('en-IN')}`,
        },
        ...(prev.activityLogs ?? []),
      ],
    }));
    return { ok: true };
  };

  const acknowledgeDailyClosing: GmsContextValue['acknowledgeDailyClosing'] = (id, ownerName) => {
    setDb((prev) => {
      const target = (prev.dailyClosings ?? []).find((c) => c.id === id);
      if (!target) return prev;
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        dailyClosings: (prev.dailyClosings ?? []).map((c) =>
          c.id === id
            ? { ...c, status: 'Acknowledged', acknowledgedBy: ownerName, acknowledgedAt: nowIso }
            : c
        ),
        notifications: [
          {
            id: `N-${Date.now().toString().slice(-6)}`,
            roleScope: 'admin',
            branchId: target.branchId,
            title: 'Daily Closing Acknowledged',
            body: `${ownerName} acknowledged closing report ${target.id} (${target.businessDate}).`,
            date: todayIso(),
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          {
            id: `LOG-${Date.now().toString().slice(-6)}`,
            timestamp: nowIso,
            user: ownerName,
            role: 'owner',
            branchId: target.branchId,
            action: 'Daily Closing Acknowledged',
            recordId: target.id,
            summary: `Acknowledged ${target.businessDate} closing report.`,
          },
          ...(prev.activityLogs ?? []),
        ],
      };
    });
  };

  const saveBranchTarget: GmsContextValue['saveBranchTarget'] = (target) => {
    setDb((prev) => {
      const list = prev.branchTargets ?? [];
      const exists = list.some((t) => t.branchId === target.branchId && t.month === target.month);
      const next = exists
        ? list.map((t) =>
            t.branchId === target.branchId && t.month === target.month ? target : t
          )
        : [target, ...list];
      return { ...prev, branchTargets: next };
    });
  };

  const updateApprovalPolicy: GmsContextValue['updateApprovalPolicy'] = (policy) => {
    setDb((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        policy: {
          ...(prev.settings.policy ?? {
            maxDiscountPercent: 10,
            expenseApprovalLimit: 10000,
            equipmentPurchaseLimit: 50000,
            lowStockThreshold: 5,
          }),
          ...policy,
        },
      },
    }));
  };

  const adjustSalaryBonusDeduction: GmsContextValue['adjustSalaryBonusDeduction'] = (
    salaryId,
    bonus,
    deduction
  ) => {
    setDb((prev) => ({
      ...prev,
      salaries: prev.salaries.map((s) => (s.id === salaryId ? { ...s, bonus, deduction } : s)),
    }));
  };

  const recordManualAttendance: GmsContextValue['recordManualAttendance'] = ({
    memberId,
    branchId,
    date,
    checkInTime,
    reason,
    actorName,
    actorRole,
  }) => {
    setDb((prev) => {
      const member = prev.members.find((m) => m.id === memberId);
      if (!member) return prev;
      const recId = `ATT-${Date.now().toString().slice(-6)}`;
      const rec: AttendanceRecord = {
        id: recId,
        memberId: member.id,
        memberName: member.fullName,
        branchId,
        date,
        checkInTime,
        device: 'Manual Correction (Admin)',
        verificationStatus: 'Manual',
      };
      return {
        ...prev,
        attendance: [rec, ...prev.attendance],
        members: prev.members.map((m) =>
          m.id === member.id
            ? {
                ...m,
                totalVisits: m.totalVisits + 1,
                lastVisitDate: date > m.lastVisitDate ? date : m.lastVisitDate,
              }
            : m
        ),
        activityLogs: [
          {
            id: `LOG-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            user: actorName,
            role: actorRole,
            branchId,
            action: 'Manual Attendance Correction',
            recordId: recId,
            summary: `${member.fullName} · ${date} ${checkInTime} — Reason: ${reason}`,
          },
          ...(prev.activityLogs ?? []),
        ],
      };
    });
  };

  const logWhatsApp: GmsContextValue['logWhatsApp'] = (w) => {
    setDb((prev) => ({
      ...prev,
      whatsappLogs: [
        { ...w, id: `WA-${Date.now().toString().slice(-4)}`, sentAt: new Date().toISOString(), status: 'Simulated Sent' },
        ...prev.whatsappLogs,
      ],
    }));
  };

  const registerMemberAccount: GmsContextValue['registerMemberAccount'] = (input) => {
    const cleanEmail = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }
    const code = input.branchId === 'BR-KMN' ? 'KMN' : 'HRB';
    const maxNum = db.members.reduce((max, m) => {
      const n = Number(m.id.split('-').pop());
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);
    const memberId = `LMF-${code}-${maxNum + 1}`;
    const defaultPlan = db.plans[0];
    const start = todayIso();
    const expDate = new Date();
    expDate.setMonth(expDate.getMonth() + (defaultPlan?.durationMonths ?? 1));
    const initials = getInitials(input.fullName);

    const newMember: MemberRecord = {
      id: memberId,
      fullName: input.fullName.trim(),
      initials,
      gender: 'Other',
      phone: input.phone.trim(),
      email: cleanEmail,
      dob: '1998-01-01',
      address: input.branchId === 'BR-KMN' ? 'Kammanahalli, Bengaluru' : 'HRBR Layout, Bengaluru',
      emergencyContact: input.phone.trim(),
      registrationDate: start,
      branchId: input.branchId,
      assignedTrainerId: null,
      planId: defaultPlan?.id ?? 'PLAN-M1',
      planStartDate: start,
      expiryDate: expDate.toISOString().slice(0, 10),
      status: 'Active',
      planAmount: defaultPlan?.price ?? 2500,
      amountPaid: 0,
      pendingAmount: defaultPlan?.price ?? 2500,
      paymentStatus: 'Pending',
      weightKg: 70,
      targetWeightKg: 66,
      fitnessGoal: 'General Fitness & Strength',
      ptActive: false,
      trainerNotes: 'Self-registered via public portal signup (demo).',
      totalVisits: 0,
      lastVisitDate: start,
    };

    const newUser: UserAccount = {
      id: `USR-${Date.now().toString().slice(-6)}`,
      email: cleanEmail,
      password: input.password,
      name: input.fullName.trim(),
      role: 'member',
      branchId: input.branchId,
      linkedMemberId: memberId,
      avatarInitials: initials,
    };

    setDb((prev) => ({
      ...prev,
      members: [newMember, ...prev.members],
      users: [...prev.users, newUser],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-5)}`,
          roleScope: 'owner',
          title: 'New Portal Signup',
          body: `${newMember.fullName} registered for ${input.branchId === 'BR-KMN' ? 'Kammanahalli' : 'HRBR Layout'}.`,
          date: start,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    return { ok: true, user: newUser };
  };

  const saveWorkoutPlan: GmsContextValue['saveWorkoutPlan'] = (plan) => {
    const nowDate = todayIso();
    const id = plan.id || `WP-${Date.now().toString().slice(-5)}`;
    const randomToken = () => `lmf_qr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    let saved!: WorkoutPlanRecord;
    setDb((prev) => {
      const existing = prev.workoutPlans.find((p) => p.id === id);
      const nextVersion = existing ? (existing.version ?? 1) + 1 : 1;
      saved = {
        ...plan,
        id,
        version: nextVersion,
        qrToken: plan.qrToken ?? existing?.qrToken ?? randomToken(),
        updatedAt: nowDate,
        createdAt: existing?.createdAt ?? plan.createdAt ?? nowDate,
      };
      const newVersions = existing
        ? [
            {
              id: `WPV-${Date.now().toString().slice(-6)}`,
              planId: id,
              version: existing.version ?? 1,
              trainerId: existing.trainerId,
              modifiedAt: nowDate,
              summary: `Saved before updating to v${nextVersion}`,
              schedule: existing.schedule,
              exercises: existing.exercises,
            },
            ...(prev.workoutPlanVersions ?? []),
          ]
        : prev.workoutPlanVersions ?? [];
      return {
        ...prev,
        workoutPlans: existing
          ? prev.workoutPlans.map((p) => (p.id === id ? saved : p))
          : [saved, ...prev.workoutPlans],
        workoutPlanVersions: newVersions,
      };
    });
    return saved ?? ({ ...plan, id, updatedAt: nowDate } as WorkoutPlanRecord);
  };

  const deleteWorkoutPlan: GmsContextValue['deleteWorkoutPlan'] = (id) => {
    setDb((prev) => ({ ...prev, workoutPlans: prev.workoutPlans.filter((p) => p.id !== id) }));
  };

  const addExercise: GmsContextValue['addExercise'] = (ex) => {
    const created: ExerciseRecord = { ...ex, id: `EX-${Date.now().toString().slice(-5)}` };
    setDb((prev) => ({ ...prev, exercises: [created, ...(prev.exercises ?? [])] }));
    return created;
  };

  const saveTrainingSession: GmsContextValue['saveTrainingSession'] = (s) => {
    const existing = db.trainingSessions ?? [];
    // Prevent double-booking the same trainer on the same date & overlapping start/end time
    if (s.status !== 'Cancelled' && s.status !== 'Missed') {
      const conflict = existing.find((x) => {
        if (s.id && x.id === s.id) return false;
        if (x.trainerId !== s.trainerId || x.date !== s.date) return false;
        if (x.status === 'Cancelled' || x.status === 'Missed') return false;
        return s.startTime < x.endTime && s.endTime > x.startTime;
      });
      if (conflict) {
        return { ok: false, error: `Time conflict: already booked ${conflict.startTime}–${conflict.endTime} (${conflict.workoutType}).` };
      }
      // Prevent scheduling during approved leave
      const onLeave = (db.trainerLeaves ?? []).find(
        (lv) => lv.trainerId === s.trainerId && lv.status === 'Approved' && s.date >= lv.startDate && s.date <= lv.endDate
      );
      if (onLeave) {
        return { ok: false, error: `Cannot schedule during approved leave (${onLeave.startDate} to ${onLeave.endDate}).` };
      }
    }
    const nowDate = todayIso();
    const id = s.id || `SES-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.trainingSessions ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: TrainingSessionRecord = {
        ...s,
        id,
        createdAt: exists ? list.find((x) => x.id === id)!.createdAt : nowDate,
        updatedAt: nowDate,
      };
      const prevRec = exists ? list.find((x) => x.id === id) : undefined;
      const justCompleted = s.status === 'Completed' && prevRec?.status !== 'Completed';
      let deducted = false;
      const nextPackages = justCompleted
        ? (prev.trainingPackages ?? []).map((pkg) => {
            if (deducted || pkg.memberId !== s.memberId || pkg.status === 'Expired' || pkg.status === 'Completed') return pkg;
            deducted = true;
            const completed = Math.min(pkg.purchasedSessions, pkg.completedSessions + 1);
            const rem = pkg.purchasedSessions - completed;
            const lowThreshold = prev.alertThresholds?.ptLowRemaining ?? 3;
            const nextStatus: TrainingPackageRecord['status'] =
              rem <= 0 ? 'Completed' : rem <= lowThreshold ? 'Nearly Completed' : 'Active';
            return { ...pkg, completedSessions: completed, status: nextStatus };
          })
        : prev.trainingPackages;

      return {
        ...prev,
        trainingSessions: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list],
        trainingPackages: nextPackages,
      };
    });
    return { ok: true };
  };

  const addFitnessAssessment: GmsContextValue['addFitnessAssessment'] = (a) => {
    const rec: FitnessAssessmentRecord = { ...a, id: `ASM-${Date.now().toString().slice(-5)}` };
    setDb((prev) => ({
      ...prev,
      fitnessAssessments: [rec, ...(prev.fitnessAssessments ?? [])],
      members: prev.members.map((m) => (m.id === a.memberId ? { ...m, weightKg: a.weightKg } : m)),
    }));
  };

  const addExercisePerformance: GmsContextValue['addExercisePerformance'] = (p) => {
    setDb((prev) => {
      const prevMax = (prev.exercisePerformance ?? [])
        .filter((x) => x.memberId === p.memberId && x.exerciseName.toLowerCase() === p.exerciseName.toLowerCase())
        .reduce((max, x) => Math.max(max, x.weightKg), 0);
      const rec: ExercisePerformanceRecord = {
        ...p,
        id: `PERF-${Date.now().toString().slice(-5)}`,
        isPR: p.weightKg > prevMax && prevMax > 0,
      };
      return { ...prev, exercisePerformance: [rec, ...(prev.exercisePerformance ?? [])] };
    });
  };

  const saveGroupSession: GmsContextValue['saveGroupSession'] = (g) => {
    const id = g.id || `GRP-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.groupSessions ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: GroupSessionRecord = { ...g, id };
      return { ...prev, groupSessions: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list] };
    });
  };

  const saveTrainerTask: GmsContextValue['saveTrainerTask'] = (t) => {
    const id = t.id || `TSK-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.trainerTasks ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: TrainerTaskRecord = { ...t, id };
      return { ...prev, trainerTasks: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list] };
    });
  };

  const requestScheduleChange: GmsContextValue['requestScheduleChange'] = (trainerId, note) => {
    setDb((prev) => ({
      ...prev,
      trainerSchedules: (prev.trainerSchedules ?? []).map((sc) =>
        sc.trainerId === trainerId ? { ...sc, pendingChangeRequest: note } : sc
      ),
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          title: 'Trainer Schedule Change Request',
          body: `${trainerId} requested a schedule update: ${note}`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const submitLeaveRequest: GmsContextValue['submitLeaveRequest'] = (l) => {
    const rec: TrainerLeaveRecord = {
      ...l,
      id: `LV-${Date.now().toString().slice(-5)}`,
      status: 'Pending',
      submittedAt: todayIso(),
    };
    setDb((prev) => ({
      ...prev,
      trainerLeaves: [rec, ...(prev.trainerLeaves ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: l.branchId,
          title: 'Trainer Leave Request',
          body: `${l.trainerName} requested leave (${l.startDate} to ${l.endDate}).`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const reviewLeaveRequest: GmsContextValue['reviewLeaveRequest'] = (id, status, reviewerName) => {
    setDb((prev) => {
      const target = (prev.trainerLeaves ?? []).find((l) => l.id === id);
      if (!target) return prev;

      const today = todayIso();
      let nextCoverages = prev.trainerCoverages ?? [];
      let nextHandovers = prev.sessionHandovers ?? [];
      const newLogs: ActivityLogRecord[] = [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: reviewerName,
          role: 'admin',
          branchId: target.branchId,
          action: `Leave ${status}`,
          recordId: target.id,
          summary: `${target.trainerName} leave ${status.toLowerCase()} (${target.startDate} to ${target.endDate})`,
        },
      ];

      // Auto-identify affected sessions & create Coverage Required + Handover checklist when approved
      if (status === 'Approved') {
        const affectedSessions = (prev.trainingSessions ?? []).filter(
          (s) =>
            s.trainerId === target.trainerId &&
            s.status === 'Scheduled' &&
            s.date >= target.startDate &&
            s.date <= target.endDate
        );
        const affectedMembers = prev.members.filter((m) => m.assignedTrainerId === target.trainerId);
        const generatedCovs: TrainerCoverageRecord[] =
          affectedSessions.length > 0
            ? affectedSessions.map((s, idx) => ({
                id: `COV-${Date.now().toString().slice(-5)}-${idx}`,
                memberId: s.memberId,
                sessionId: s.id,
                branchId: target.branchId,
                originalTrainerId: target.trainerId,
                replacementTrainerId: null,
                startDate: target.startDate,
                endDate: target.endDate,
                reason: `Leave approved: ${target.reason}`,
                leaveId: target.id,
                status: 'Coverage Required',
                createdAt: today,
              }))
            : affectedMembers.slice(0, 1).map((m) => ({
                id: `COV-${Date.now().toString().slice(-5)}`,
                memberId: m.id,
                branchId: target.branchId,
                originalTrainerId: target.trainerId,
                replacementTrainerId: null,
                startDate: target.startDate,
                endDate: target.endDate,
                reason: `Leave approved: ${target.reason}`,
                leaveId: target.id,
                status: 'Coverage Required',
                createdAt: today,
              }));

        const generatedHandovers: SessionHandoverRecord[] = generatedCovs.map((cov, idx) => ({
          id: `HO-${Date.now().toString().slice(-5)}-${idx}`,
          memberId: cov.memberId,
          sessionId: cov.sessionId,
          branchId: target.branchId,
          coverageId: cov.id,
          originalTrainerId: target.trainerId,
          replacementTrainerId: null,
          exercisesCompleted: 'Pending trainer handover notes',
          exercisesPending: 'Upcoming sessions during leave window',
          setsRepsSummary: 'See active workout plan',
          weightsUsed: 'See recent exercise performance logs',
          memberPerformance: 'Awaiting pre-leave notes',
          memberFeedback: '',
          nextSteps: 'Follow assigned workout plan without altering permanent ownership.',
          pendingTasks: 'Complete scheduled session & record handover notes',
          status: 'Handover Pending',
          date: today,
        }));

        nextCoverages = [...generatedCovs, ...nextCoverages];
        nextHandovers = [...generatedHandovers, ...nextHandovers];
      }

      return {
        ...prev,
        trainerLeaves: (prev.trainerLeaves ?? []).map((l) =>
          l.id === id ? { ...l, status, reviewedBy: reviewerName } : l
        ),
        trainerCoverages: nextCoverages,
        sessionHandovers: nextHandovers,
        activityLogs: [...newLogs, ...(prev.activityLogs ?? [])],
        notifications: [
          {
            id: `N-${Date.now().toString().slice(-6)}`,
            roleScope: 'trainer',
            branchId: target.branchId,
            title: `Leave ${status}`,
            body: `${reviewerName} ${status.toLowerCase()} your leave (${target.startDate} to ${target.endDate}).${status === 'Approved' ? ' Coverage requests generated for Vice Admin review.' : ''}`,
            date: today,
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const saveFollowUp: GmsContextValue['saveFollowUp'] = (f) => {
    const id = f.id || `FU-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.followUps ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: FollowUpRecord = { ...f, id, createdAt: todayIso() };
      return { ...prev, followUps: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list] };
    });
  };

  const sendTrainerMessage: GmsContextValue['sendTrainerMessage'] = (m) => {
    setDb((prev) => ({
      ...prev,
      messages: [
        { ...m, id: `MSG-${Date.now().toString().slice(-6)}`, sentAt: new Date().toISOString() },
        ...prev.messages,
      ],
    }));
  };

  const saveProgressReport: GmsContextValue['saveProgressReport'] = (r) => {
    const id = r.id || `PR-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.progressReports ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: ProgressReportRecord = { ...r, id, createdAt: todayIso() };
      return { ...prev, progressReports: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list] };
    });
  };

  const addProgressPhoto: GmsContextValue['addProgressPhoto'] = (memberId, weightKg, note, photoUrl, consentGiven) => {
    setDb((prev) => ({
      ...prev,
      progressRecords: [
        ...prev.progressRecords,
        { id: `PRG-${Date.now().toString().slice(-6)}`, memberId, date: todayIso(), weightKg, note, photoUrl, consentGiven },
      ],
      members: prev.members.map((m) => (m.id === memberId ? { ...m, weightKg } : m)),
    }));
  };

  const saveMemberGoal: GmsContextValue['saveMemberGoal'] = (goal) => {
    const today = todayIso();
    const id = goal.id || `GL-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.memberGoals ?? [];
      const existing = list.find((g) => g.id === id);
      const rec: MemberGoalRecord = {
        ...goal,
        id,
        createdAt: existing?.createdAt ?? today,
        updatedAt: today,
      };
      return {
        ...prev,
        memberGoals: existing ? list.map((g) => (g.id === id ? rec : g)) : [rec, ...list],
      };
    });
  };

  const addExerciseSubstitution: GmsContextValue['addExerciseSubstitution'] = (sub, newExerciseName) => {
    const today = todayIso();
    setDb((prev) => {
      const plan = prev.workoutPlans.find((p) => p.id === sub.planId);
      if (!plan) return prev;
      const nextVersion = (plan.version ?? 1) + 1;
      const prevVersionSnap = {
        id: `WPV-${Date.now().toString().slice(-6)}`,
        planId: plan.id,
        version: plan.version ?? 1,
        trainerId: sub.trainerId,
        modifiedAt: today,
        summary: `Before substituting ${sub.originalExercise} → ${newExerciseName}`,
        schedule: plan.schedule,
        exercises: plan.exercises,
      };
      const updatedExercises = plan.exercises.map((ex) =>
        ex.name === sub.originalExercise ? { ...ex, name: newExerciseName, notes: `Substituted: ${sub.reason}` } : ex
      );
      return {
        ...prev,
        workoutPlans: prev.workoutPlans.map((p) =>
          p.id === plan.id ? { ...p, version: nextVersion, exercises: updatedExercises, updatedAt: today } : p
        ),
        workoutPlanVersions: [prevVersionSnap, ...(prev.workoutPlanVersions ?? [])],
        exerciseSubstitutions: [
          { ...sub, id: `SUB-${Date.now().toString().slice(-5)}`, date: today },
          ...(prev.exerciseSubstitutions ?? []),
        ],
      };
    });
  };

  const regenerateWorkoutQr: GmsContextValue['regenerateWorkoutQr'] = (planId) => {
    const token = `lmf_qr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    setDb((prev) => ({
      ...prev,
      workoutPlans: prev.workoutPlans.map((p) => (p.id === planId ? { ...p, qrToken: token, updatedAt: todayIso() } : p)),
    }));
    return token;
  };

  const restoreWorkoutVersion: GmsContextValue['restoreWorkoutVersion'] = (planId, versionId, trainerId) => {
    const today = todayIso();
    setDb((prev) => {
      const plan = prev.workoutPlans.find((p) => p.id === planId);
      const old = (prev.workoutPlanVersions ?? []).find((v) => v.id === versionId);
      if (!plan || !old) return prev;
      const nextVersion = (plan.version ?? 1) + 1;
      const snap = {
        id: `WPV-${Date.now().toString().slice(-6)}`,
        planId,
        version: plan.version ?? 1,
        trainerId,
        modifiedAt: today,
        summary: `Saved before restoring v${old.version}`,
        schedule: plan.schedule,
        exercises: plan.exercises,
      };
      return {
        ...prev,
        workoutPlans: prev.workoutPlans.map((p) =>
          p.id === planId ? { ...p, version: nextVersion, schedule: old.schedule, exercises: old.exercises, updatedAt: today } : p
        ),
        workoutPlanVersions: [snap, ...(prev.workoutPlanVersions ?? [])],
      };
    });
  };

  const addRecoveryRecord: GmsContextValue['addRecoveryRecord'] = (rec) => {
    setDb((prev) => ({
      ...prev,
      recoveryRecords: [{ ...rec, id: `REC-${Date.now().toString().slice(-5)}` }, ...(prev.recoveryRecords ?? [])],
    }));
  };

  const toggleKnowledgeBookmark: GmsContextValue['toggleKnowledgeBookmark'] = (resourceId, trainerId) => {
    setDb((prev) => ({
      ...prev,
      knowledgeResources: (prev.knowledgeResources ?? []).map((r) => {
        if (r.id !== resourceId) return r;
        const has = r.bookmarkedByTrainerIds.includes(trainerId);
        return {
          ...r,
          bookmarkedByTrainerIds: has
            ? r.bookmarkedByTrainerIds.filter((x) => x !== trainerId)
            : [...r.bookmarkedByTrainerIds, trainerId],
        };
      }),
    }));
  };

  const saveMemberTrainingNote: GmsContextValue['saveMemberTrainingNote'] = (note) => {
    const today = todayIso();
    const id = note.id || `NT-${Date.now().toString().slice(-5)}`;
    setDb((prev) => {
      const list = prev.memberTrainingNotes ?? [];
      const existing = list.find((n) => n.id === id);
      const historyEntry = { date: today, user: note.updatedBy, text: note.content };
      const rec: MemberTrainingNoteRecord = {
        ...note,
        id,
        updatedAt: today,
        history: existing ? [historyEntry, ...existing.history] : [historyEntry],
      };
      return {
        ...prev,
        memberTrainingNotes: existing ? list.map((n) => (n.id === id ? rec : n)) : [rec, ...list],
      };
    });
  };

  const addTrainerCertification: GmsContextValue['addTrainerCertification'] = (cert) => {
    setDb((prev) => ({
      ...prev,
      trainerCertifications: [
        { ...cert, id: `CRT-${Date.now().toString().slice(-5)}`, status: 'Pending Verification' },
        ...(prev.trainerCertifications ?? []),
      ],
    }));
  };

  const verifyTrainerCertification: GmsContextValue['verifyTrainerCertification'] = (certId, status, verifierName) => {
    setDb((prev) => ({
      ...prev,
      trainerCertifications: (prev.trainerCertifications ?? []).map((c) =>
        c.id === certId ? { ...c, status, verifiedBy: verifierName } : c
      ),
    }));
  };

  const updateAlertThresholds: GmsContextValue['updateAlertThresholds'] = (patch) => {
    setDb((prev) => ({
      ...prev,
      alertThresholds: {
        ...(prev.alertThresholds ?? { noAttendanceDays: 3, assessmentStaleDays: 30, ptLowRemaining: 3 }),
        ...patch,
      },
    }));
  };

  // --- Cross-Trainer Coordination, Coverage, Handovers & Queries ---
  const updateTrainerAvailability: GmsContextValue['updateTrainerAvailability'] = (trainerId, status) => {
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === trainerId ? { ...t, availabilityStatus: status } : t
      ),
    }));
  };

  const createCoverageRequest: GmsContextValue['createCoverageRequest'] = (cov) => {
    const id = `COV-${Date.now().toString().slice(-5)}`;
    const today = todayIso();
    setDb((prev) => ({
      ...prev,
      trainerCoverages: [{ ...cov, id, createdAt: today }, ...(prev.trainerCoverages ?? [])],
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: prev.trainers.find((t) => t.id === cov.originalTrainerId)?.name ?? 'Trainer',
          role: 'trainer',
          branchId: cov.branchId,
          action: 'Coverage Requested',
          recordId: id,
          summary: `Temporary coverage requested for ${cov.memberId} (${cov.startDate} to ${cov.endDate})`,
        },
        ...(prev.activityLogs ?? []),
      ],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: cov.branchId,
          title: 'Coverage Request Pending',
          body: `Coverage needed for ${cov.memberId} (${cov.startDate} – ${cov.endDate}).`,
          date: today,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const assignCoverageTrainer: GmsContextValue['assignCoverageTrainer'] = (coverageId, replacementTrainerId, approverName) => {
    const target = (db.trainerCoverages ?? []).find((c) => c.id === coverageId);
    if (!target) return { ok: false, error: 'Coverage request not found.' };
    if (replacementTrainerId === target.originalTrainerId) {
      return { ok: false, error: 'Cannot assign the absent original trainer as replacement.' };
    }
    // Double-booking / overlapping coverage guard
    const overlap = (db.trainerCoverages ?? []).find(
      (c) =>
        c.id !== coverageId &&
        c.replacementTrainerId === replacementTrainerId &&
        ['Assigned', 'In Progress'].includes(c.status) &&
        target.sessionId &&
        c.sessionId === target.sessionId
    );
    if (overlap) return { ok: false, error: 'Another trainer is already assigned to this session.' };

    const repTrainer = db.trainers.find((t) => t.id === replacementTrainerId);
    setDb((prev) => ({
      ...prev,
      trainerCoverages: (prev.trainerCoverages ?? []).map((c) =>
        c.id === coverageId
          ? { ...c, replacementTrainerId, approvedBy: approverName, status: 'Assigned' }
          : c
      ),
      sessionHandovers: (prev.sessionHandovers ?? []).map((h) =>
        h.coverageId === coverageId ? { ...h, replacementTrainerId, status: 'Awaiting Acceptance' } : h
      ),
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: approverName,
          role: 'admin',
          branchId: target.branchId,
          action: 'Coverage Assigned',
          recordId: coverageId,
          summary: `${repTrainer?.name ?? replacementTrainerId} temporarily assigned for ${target.memberId} (${target.startDate}–${target.endDate})`,
        },
        ...(prev.activityLogs ?? []),
      ],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'trainer',
          branchId: target.branchId,
          title: 'Coverage Assignment Confirmed',
          body: `${approverName} assigned ${repTrainer?.name ?? replacementTrainerId} temporary coverage for ${target.memberId} (${target.startDate} to ${target.endDate}).`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    return { ok: true };
  };

  const updateCoverageStatus: GmsContextValue['updateCoverageStatus'] = (coverageId, status, actorName) => {
    setDb((prev) => {
      const target = (prev.trainerCoverages ?? []).find((c) => c.id === coverageId);
      if (!target) return prev;
      return {
        ...prev,
        trainerCoverages: (prev.trainerCoverages ?? []).map((c) => (c.id === coverageId ? { ...c, status } : c)),
        activityLogs: [
          {
            id: `LOG-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            user: actorName,
            role: 'trainer',
            branchId: target.branchId,
            action: `Coverage ${status}`,
            recordId: coverageId,
            summary: `Coverage for ${target.memberId} updated to ${status}`,
          },
          ...(prev.activityLogs ?? []),
        ],
      };
    });
  };

  const saveSessionHandover: GmsContextValue['saveSessionHandover'] = (ho) => {
    const id = ho.id || `HO-${Date.now().toString().slice(-5)}`;
    const today = todayIso();
    setDb((prev) => {
      const list = prev.sessionHandovers ?? [];
      const exists = list.some((x) => x.id === id);
      const rec: SessionHandoverRecord = { ...ho, id, date: today };
      return {
        ...prev,
        sessionHandovers: exists ? list.map((x) => (x.id === id ? rec : x)) : [rec, ...list],
        activityLogs: [
          {
            id: `LOG-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            user: prev.trainers.find((t) => t.id === ho.originalTrainerId)?.name ?? 'Trainer',
            role: 'trainer',
            branchId: ho.branchId,
            action: 'Handover Note Saved',
            recordId: id,
            summary: `Session handover note recorded for ${ho.memberId}`,
          },
          ...(prev.activityLogs ?? []),
        ],
      };
    });
  };

  const updateHandoverStatus: GmsContextValue['updateHandoverStatus'] = (handoverId, status, actorName) => {
    setDb((prev) => ({
      ...prev,
      sessionHandovers: (prev.sessionHandovers ?? []).map((h) =>
        h.id === handoverId ? { ...h, status, acknowledgedAt: status === 'Accepted' ? todayIso() : h.acknowledgedAt } : h
      ),
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          user: actorName,
          role: 'trainer',
          branchId: 'BR-KMN',
          action: `Handover ${status}`,
          recordId: handoverId,
          summary: `${actorName} updated handover ${handoverId} to ${status}`,
        },
        ...(prev.activityLogs ?? []),
      ],
    }));
  };

  const createMemberQuery: GmsContextValue['createMemberQuery'] = (q) => {
    const id = `QRY-${Date.now().toString().slice(-5)}`;
    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      memberQueries: [
        { ...q, id, status: 'Open', responses: [], createdAt: nowIso, updatedAt: nowIso },
        ...(prev.memberQueries ?? []),
      ],
      activityLogs: [
        {
          id: `LOG-${Date.now().toString().slice(-6)}`,
          timestamp: nowIso,
          user: q.createdByTrainerName,
          role: 'trainer',
          branchId: q.branchId,
          action: 'Member Query Raised',
          recordId: id,
          summary: `${q.category} query on ${q.memberName}: ${q.title}`,
        },
        ...(prev.activityLogs ?? []),
      ],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'trainer',
          branchId: q.branchId,
          title: `New Query: ${q.memberName}`,
          body: `${q.createdByTrainerName} raised a ${q.priority} priority query: "${q.title}".`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const addMemberQueryResponse: GmsContextValue['addMemberQueryResponse'] = (queryId, resp) => {
    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      memberQueries: (prev.memberQueries ?? []).map((q) =>
        q.id === queryId
          ? {
              ...q,
              status: q.status === 'Open' ? 'Responded' : q.status,
              updatedAt: nowIso,
              responses: [...q.responses, { ...resp, id: `QR-${Date.now().toString().slice(-5)}`, createdAt: nowIso }],
            }
          : q
      ),
    }));
  };

  const updateMemberQueryStatus: GmsContextValue['updateMemberQueryStatus'] = (queryId, status, resolutionNote, escalate) => {
    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      memberQueries: (prev.memberQueries ?? []).map((q) =>
        q.id === queryId
          ? {
              ...q,
              status,
              resolutionNote: resolutionNote ?? q.resolutionNote,
              escalatedToAdmin: escalate ?? q.escalatedToAdmin,
              updatedAt: nowIso,
            }
          : q
      ),
      notifications: escalate
        ? [
            {
              id: `N-${Date.now().toString().slice(-6)}`,
              roleScope: 'admin',
              title: 'Member Query Escalated',
              body: `Query ${queryId} was escalated to Vice Admin for review.`,
              date: todayIso(),
              read: false,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
  };

  const addMemberComplaint: GmsContextValue['addMemberComplaint'] = (c) => {
    const id = `CMP-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({
      ...prev,
      memberComplaints: [{ ...c, id, submittedAt: todayIso() }, ...(prev.memberComplaints ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: c.branchId,
          title: 'Member Complaint Escalated',
          body: `${c.memberName}: ${c.category} complaint routed to Vice Admin.`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  // --- Phase 4 Member Self-Service Actions ---
  const saveSelfGuidedWorkout: GmsContextValue['saveSelfGuidedWorkout'] = (log) => {
    const id = `SGW-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({
      ...prev,
      selfGuidedWorkouts: [{ ...log, id }, ...(prev.selfGuidedWorkouts ?? [])],
    }));
  };

  const addSelfMeasurement: GmsContextValue['addSelfMeasurement'] = (rec) => {
    const id = `SM-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({
      ...prev,
      selfMeasurements: [{ ...rec, id, source: 'Member-Entered' }, ...(prev.selfMeasurements ?? [])],
    }));
  };

  const toggleSavedExercise: GmsContextValue['toggleSavedExercise'] = (memberId, exerciseId) => {
    setDb((prev) => {
      const map = prev.savedExerciseIds ?? {};
      const cur = map[memberId] ?? [];
      const next = cur.includes(exerciseId) ? cur.filter((x) => x !== exerciseId) : [...cur, exerciseId];
      return { ...prev, savedExerciseIds: { ...map, [memberId]: next } };
    });
  };

  const addNutritionLog: GmsContextValue['addNutritionLog'] = (log) => {
    const id = `NL-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({ ...prev, nutritionLogs: [{ ...log, id }, ...(prev.nutritionLogs ?? [])] }));
  };

  const toggleNutritionShare: GmsContextValue['toggleNutritionShare'] = (logId) => {
    setDb((prev) => ({
      ...prev,
      nutritionLogs: (prev.nutritionLogs ?? []).map((n) =>
        n.id === logId ? { ...n, sharedWithTrainer: !n.sharedWithTrainer } : n
      ),
    }));
  };

  const updateWaterIntake: GmsContextValue['updateWaterIntake'] = (memberId, date, liters) => {
    setDb((prev) => {
      const list = prev.waterIntakeLogs ?? [];
      const exists = list.some((w) => w.memberId === memberId && w.date === date);
      const next = Math.max(0, Math.round(liters * 10) / 10);
      return {
        ...prev,
        waterIntakeLogs: exists
          ? list.map((w) => (w.memberId === memberId && w.date === date ? { ...w, liters: next } : w))
          : [...list, { memberId, date, liters: next }],
      };
    });
  };

  const submitAttendanceCorrection: GmsContextValue['submitAttendanceCorrection'] = (req) => {
    const id = `AC-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({
      ...prev,
      attendanceCorrections: [{ ...req, id, status: 'Pending', submittedAt: todayIso() }, ...(prev.attendanceCorrections ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: req.branchId,
          title: 'Attendance Correction Request',
          body: `${req.memberId} requested a correction for ${req.date} (${req.claimedTime}).`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const submitMembershipRequest: GmsContextValue['submitMembershipRequest'] = (req) => {
    const id = `MR-${Date.now().toString().slice(-5)}`;
    setDb((prev) => ({
      ...prev,
      membershipRequests: [{ ...req, id, status: 'Pending', submittedAt: todayIso() }, ...(prev.membershipRequests ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: req.branchId,
          title: `Membership ${req.type} Request`,
          body: `${req.memberId} submitted a ${req.type.toLowerCase()} request (${req.durationNote}).`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const createSupportTicket: GmsContextValue['createSupportTicket'] = (t) => {
    const id = `TKT-${Date.now().toString().slice(-5)}`;
    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      supportTickets: [{ ...t, id, status: 'Open', responses: [], createdAt: nowIso, updatedAt: nowIso }, ...(prev.supportTickets ?? [])],
      notifications: [
        {
          id: `N-${Date.now().toString().slice(-6)}`,
          roleScope: 'admin',
          branchId: t.branchId,
          title: `Support Ticket: ${t.category}`,
          body: `${t.memberName} opened ticket ${id} (${t.priority} priority).`,
          date: todayIso(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  };

  const setProgressPhotoConsent: GmsContextValue['setProgressPhotoConsent'] = (memberId, consent) => {
    setDb((prev) => ({
      ...prev,
      progressPhotoConsent: { ...(prev.progressPhotoConsent ?? {}), [memberId]: consent },
    }));
  };

  const updateSettings: GmsContextValue['updateSettings'] = (patch) => {
    setDb((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        notifications: patch.notifications ? { ...prev.settings.notifications, ...patch.notifications } : prev.settings.notifications,
        permissions: patch.permissions ? { ...prev.settings.permissions, ...patch.permissions } : prev.settings.permissions,
      },
    }));
  };

  return (
    <GmsContext.Provider
      value={{
        db,
        resetDemoData,
        addBranch,
        updateBranch,
        addMember,
        updateMember,
        deactivateMember,
        addTrainer,
        updateTrainer,
        assignMemberTrainer,
        addPlan,
        updatePlan,
        recordCheckIn,
        syncDevice,
        addPayment,
        renewMembership,
        addProgressRecord,
        addExpense,
        deleteExpense,
        paySalary,
        addEquipment,
        updateEquipment,
        deleteOrArchiveEquipment,
        restoreEquipment,
        addEquipmentCategory,
        addEquipmentMaintenance,
        updateEquipmentMaintenance,
        addEquipmentPurchase,
        addProduct,
        updateProduct,
        recordProductSale,
        addMaintenance,
        updateMaintenance,
        logActivity,
        submitApprovalRequest,
        reviewApprovalRequest,
        submitDailyClosing,
        acknowledgeDailyClosing,
        saveBranchTarget,
        updateApprovalPolicy,
        addNotification,
        markNotificationRead,
        adjustSalaryBonusDeduction,
        recordManualAttendance,
        logWhatsApp,
        registerMemberAccount,
        saveWorkoutPlan,
        deleteWorkoutPlan,
        addExercise,
        saveTrainingSession,
        addFitnessAssessment,
        addExercisePerformance,
        saveGroupSession,
        saveTrainerTask,
        requestScheduleChange,
        submitLeaveRequest,
        reviewLeaveRequest,
        saveFollowUp,
        sendTrainerMessage,
        saveProgressReport,
        addProgressPhoto,
        saveMemberGoal,
        addExerciseSubstitution,
        regenerateWorkoutQr,
        restoreWorkoutVersion,
        addRecoveryRecord,
        toggleKnowledgeBookmark,
        saveMemberTrainingNote,
        addTrainerCertification,
        verifyTrainerCertification,
        updateAlertThresholds,
        updateTrainerAvailability,
        createCoverageRequest,
        assignCoverageTrainer,
        updateCoverageStatus,
        saveSessionHandover,
        updateHandoverStatus,
        createMemberQuery,
        addMemberQueryResponse,
        updateMemberQueryStatus,
        addMemberComplaint,
        saveSelfGuidedWorkout,
        addSelfMeasurement,
        toggleSavedExercise,
        addNutritionLog,
        toggleNutritionShare,
        updateWaterIntake,
        submitAttendanceCorrection,
        submitMembershipRequest,
        createSupportTicket,
        setProgressPhotoConsent,
        updateSettings,
      }}
    >
      {children}
    </GmsContext.Provider>
  );
}

export function useGms() {
  const ctx = useContext(GmsContext);
  if (!ctx) throw new Error('useGms must be used inside GmsProvider');
  return ctx;
}
