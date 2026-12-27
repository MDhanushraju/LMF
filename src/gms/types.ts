export type UserRole = 'owner' | 'admin' | 'trainer' | 'member';
export type BranchId = 'BR-KMN' | 'BR-HRBR';
export type PaymentStatus = 'Paid' | 'Partial' | 'Pending' | 'Refunded';
export type MembershipStatus = 'Active' | 'Inactive' | 'Expired';
export type DateFilterPreset = 'today' | 'week' | 'month' | 'year' | 'custom';

export interface UserAccount {
  id: string;
  email: string;
  password: string; // demo mock only — never store plain passwords in production
  name: string;
  role: UserRole;
  branchId?: BranchId;
  linkedTrainerId?: string;
  linkedMemberId?: string;
  avatarInitials: string;
}

export interface BranchRecord {
  id: BranchId | string;
  code: string;
  name: string;
  address: string;
  contactNumber: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  status: 'Active' | 'Inactive';
  deviceId: string;
  deviceName: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  durationMonths: number;
  price: number;
  category: 'Standard' | 'Personal Training';
  benefits: string[];
  active: boolean;
}

export type TrainerAvailabilityStatus =
  | 'Available'
  | 'Currently Training'
  | 'On Break'
  | 'On Leave'
  | 'Unavailable';

export interface TrainerRecord {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  dob: string; // ISO YYYY-MM-DD
  branchId: string;
  joiningDate: string; // ISO
  specialization: string;
  monthlySalary: number;
  status: 'Active' | 'On Leave' | 'Inactive';
  availabilityStatus?: TrainerAvailabilityStatus;
  attendanceRate: number;
  rating: number;
}

export interface MemberRecord {
  id: string;
  fullName: string;
  initials: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  dob: string; // ISO YYYY-MM-DD
  address: string;
  emergencyContact: string;
  registrationDate: string; // ISO
  branchId: string;
  assignedTrainerId: string | null;
  planId: string;
  planStartDate: string; // ISO
  expiryDate: string; // ISO
  status: MembershipStatus;
  planAmount: number;
  amountPaid: number;
  pendingAmount: number;
  paymentStatus: PaymentStatus;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: string;
  ptActive: boolean;
  ptExpiryDate?: string;
  trainerNotes: string;
  totalVisits: number;
  lastVisitDate: string; // ISO
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  memberName: string;
  branchId: string;
  date: string; // ISO YYYY-MM-DD
  checkInTime: string; // HH:mm AM/PM
  device: string;
  verificationStatus: 'Verified' | 'Manual' | 'Flagged';
}

export interface TrainerAttendanceRecord {
  id: string;
  trainerId: string;
  trainerName: string;
  branchId: string;
  date: string; // ISO YYYY-MM-DD
  checkInTime: string; // HH:mm AM/PM
  verificationStatus: 'Verified' | 'Manual';
}

export interface FingerprintDevice {
  id: string;
  name: string;
  branchId: string;
  model: string;
  ipAddress: string;
  status: 'Online' | 'Offline' | 'Syncing';
  lastSync: string; // ISO datetime
  scansToday: number;
  firmware: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  memberId: string;
  memberName: string;
  branchId: string;
  date: string; // ISO YYYY-MM-DD
  amount: number;
  type: 'Membership' | 'Personal Training' | 'Renewal' | 'Partial' | 'Refund';
  method: 'UPI' | 'Card' | 'Cash' | 'Bank Transfer' | 'Other';
  status: PaymentStatus;
  recordedBy?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'Rent'
  | 'Electricity'
  | 'Water'
  | 'Internet'
  | 'Cleaning'
  | 'Maintenance'
  | 'Equipment Repair'
  | 'Equipment Maintenance'
  | 'Staff Salaries'
  | 'Staff Expenses'
  | 'Marketing'
  | 'Other';

export interface ExpenseRecord {
  id: string;
  branchId: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string; // ISO YYYY-MM-DD
  paidTo: string;
  paymentMethod?: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Other';
  receiptName?: string;
  recordedBy?: string;
  approvalStatus?: 'Approved' | 'Pending' | 'Rejected';
}

export interface SalaryPaymentRecord {
  id: string;
  trainerId: string;
  trainerName: string;
  branchId: string;
  month: string; // e.g. "Dec 2026"
  monthlySalary: number;
  paidAmount: number;
  pendingAmount: number;
  bonus?: number;
  deduction?: number;
  paymentDate?: string; // ISO
  status: 'Paid' | 'Partial' | 'Pending';
}

export type EquipmentStatus =
  | 'Available'
  | 'Limited Availability'
  | 'Under Maintenance'
  | 'Unavailable'
  | 'Retired';

export type EquipmentCategoryIconKey =
  | 'dumbbell'
  | 'heart-pulse'
  | 'zap'
  | 'shield'
  | 'layers'
  | 'box';

export interface EquipmentCategoryRecord {
  id: string;
  name: string;
  description: string;
  iconKey: EquipmentCategoryIconKey;
  isCustom?: boolean;
  presets?: string[];
}

export interface EquipmentMaintenanceEntry {
  id: string;
  equipmentId: string;
  equipmentName: string;
  branchId: string;
  date: string; // ISO YYYY-MM-DD
  issue: string;
  actionTaken: string;
  cost: number; // INR
  technician: string;
  unitsAffected: number;
  status: 'Open' | 'In Progress' | 'Resolved';
  resolutionDate?: string; // ISO YYYY-MM-DD
}

export interface EquipmentPurchaseEntry {
  id: string;
  equipmentId: string;
  date: string; // ISO YYYY-MM-DD
  quantity: number;
  unitCost: number; // INR
  totalCost: number; // INR
  vendor: string;
  invoiceNo?: string;
  notes?: string;
}

export interface EquipmentRecord {
  id: string;
  name: string;
  category: string;
  categoryId?: string;
  brand?: string;
  quantity?: number;
  weightOrCapacity?: string;
  purchaseCost?: number; // cost per unit in INR
  branchId: string;
  purchaseDate: string; // ISO
  warranty?: string;
  description?: string;
  imageUrl?: string;
  condition: 'Excellent' | 'Good' | 'Needs Service' | 'Out of Order';
  retired?: boolean;
  archived?: boolean;
  archivedAt?: string;
  lastMaintenance: string; // ISO
  nextMaintenance: string; // ISO
  issues: string;
}

export interface ProductServiceRecord {
  id: string;
  name: string;
  kind: 'Product' | 'Service';
  price: number;
  branchAvailability: 'Both' | 'BR-KMN' | 'BR-HRBR';
  stockOrDuration: string;
  stockQty?: number;
  active: boolean;
}

export interface ProductSaleRecord {
  id: string;
  productId: string;
  productName: string;
  kind: 'Product' | 'Service';
  branchId: string;
  memberName?: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Other';
  date: string; // ISO YYYY-MM-DD
  recordedBy: string;
}

export interface MaintenanceRequest {
  id: string;
  branchId: string;
  equipmentName: string;
  issue: string;
  kind: 'Mechanical' | 'Electrical' | 'General';
  requestDate: string; // ISO
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedPerson: string;
  status: 'Open' | 'Pending' | 'In Progress' | 'Resolved' | 'Completed' | 'Rejected';
  photoUrl?: string;
  resolutionDate?: string;
}

export interface ApprovalPolicy {
  maxDiscountPercent: number;
  expenseApprovalLimit: number;
  equipmentPurchaseLimit: number;
  lowStockThreshold: number;
}

export type ApprovalRequestType =
  | 'Expense Over Limit'
  | 'Membership Discount'
  | 'Equipment Purchase'
  | 'Trainer Salary Change'
  | 'Branch Transfer'
  | 'Payment Reversal';

export interface ApprovalRequestRecord {
  id: string;
  type: ApprovalRequestType;
  branchId: string;
  requestedBy: string;
  requestedByRole: UserRole;
  amount?: number;
  recordId?: string;
  description: string;
  attachmentName?: string;
  submittedAt: string; // ISO datetime
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface DailyClosingReportRecord {
  id: string;
  branchId: string;
  businessDate: string; // ISO YYYY-MM-DD
  submittedBy: string;
  submittedAt: string; // ISO datetime
  revision: number;
  revisionReason?: string;
  totalAttendance: number;
  newRegistrations: number;
  membershipRenewals: number;
  recordedCollections: number;
  recordedCash: number;
  recordedUpi: number;
  recordedCard: number;
  recordedTransfer: number;
  recordedOther: number;
  actualCash: number;
  actualUpi: number;
  actualCard: number;
  actualTransfer: number;
  actualOther: number;
  discrepancy: number;
  expensesRecorded: number;
  pendingPayments: number;
  issuesNotes: string;
  status: 'Submitted' | 'Acknowledged' | 'Revision Requested';
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export interface ActivityLogRecord {
  id: string;
  timestamp: string; // ISO datetime
  user: string;
  role: UserRole;
  branchId: string;
  action: string;
  recordId: string;
  summary: string;
}

export interface BranchTargetRecord {
  branchId: string;
  month: string; // YYYY-MM
  newRegistrations: number;
  revenue: number;
  renewals: number;
  attendance: number;
}

export interface WhatsAppMessageLog {
  id: string;
  category:
    | 'Birthday Wishes'
    | 'Membership Expiry'
    | 'Payment Reminders'
    | 'Offers'
    | 'Announcements'
    | 'Inactive Member Reminders';
  branchScope: 'All' | 'BR-KMN' | 'BR-HRBR';
  recipientGroup: string;
  recipientCount: number;
  message: string;
  sentAt: string; // ISO datetime
  status: 'Simulated Sent' | 'Queued';
}

export interface WorkoutExerciseItem {
  name: string;
  sets: number;
  reps: string;
  weight?: string;
  restSec?: number;
  instructions?: string;
  notes?: string;
  completed?: boolean;
}

export interface WorkoutDaySchedule {
  day: string;
  focus: string;
  isRest?: boolean;
  exercises: WorkoutExerciseItem[];
}

export interface WorkoutPlanRecord {
  id: string;
  trainerId: string;
  memberId: string; // empty string if reusable template
  branchId?: string;
  title: string;
  schedule: string;
  fitnessGoal?: string;
  durationWeeks?: number;
  frequencyPerWeek?: number;
  startDate?: string;
  endDate?: string;
  status?: 'Draft' | 'Active' | 'Completed' | 'Paused' | 'Archived';
  isTemplate?: boolean;
  notes?: string;
  days?: WorkoutDaySchedule[];
  exercises: WorkoutExerciseItem[];
  version?: number;
  qrToken?: string;
  updatedAt: string;
  createdAt?: string;
  createdBy?: string;
}

export interface MemberGoalRecord {
  id: string;
  memberId: string;
  trainerId: string;
  branchId: string;
  category:
    | 'Weight Loss'
    | 'Muscle Building'
    | 'Strength Improvement'
    | 'General Fitness'
    | 'Endurance'
    | 'Flexibility'
    | 'Fitness Maintenance';
  name: string;
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  targetDate: string;
  status: 'On Track' | 'At Risk' | 'Completed';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingPackageRecord {
  id: string;
  memberId: string;
  trainerId: string;
  branchId: string;
  name: string;
  purchasedSessions: number;
  completedSessions: number;
  startDate: string;
  expiryDate: string;
  status: 'Active' | 'Nearly Completed' | 'Completed' | 'Expired';
}

export interface WorkoutPlanVersionRecord {
  id: string;
  planId: string;
  version: number;
  trainerId: string;
  modifiedAt: string;
  summary: string;
  schedule: string;
  exercises: WorkoutExerciseItem[];
}

export interface ExerciseSubstitutionRecord {
  id: string;
  planId: string;
  trainerId: string;
  date: string;
  originalExercise: string;
  replacementExercise: string;
  reason: string;
}

export interface RecoveryRecord {
  id: string;
  memberId: string;
  trainerId: string;
  branchId: string;
  date: string;
  restDaysPerWeek: number;
  trainingFrequency: number;
  avgDurationMin: number;
  fatigueLevel: 1 | 2 | 3 | 4 | 5;
  notes: string;
  recommendations: string;
}

export interface KnowledgeResourceRecord {
  id: string;
  title: string;
  category:
    | 'Exercise Techniques'
    | 'Muscle Groups'
    | 'Training Guidelines'
    | 'Equipment Instructions'
    | 'Workout Templates'
    | 'Fitness Assessments'
    | 'Internal Training Videos'
    | 'Gym Operating Procedures';
  description: string;
  url: string;
  kind: 'Video' | 'Document';
  dateAdded: string;
  status: 'Published' | 'Draft';
  bookmarkedByTrainerIds: string[];
}

export interface MemberFeedbackRecord {
  id: string;
  sessionId: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  sessionRating: number;
  communicationRating: number;
  difficulty: 'Too Easy' | 'Just Right' | 'Challenging' | 'Too Hard';
  overallRating: number;
  comments: string;
  submittedAt: string;
}

export interface MemberTrainingNoteRecord {
  id: string;
  memberId: string;
  branchId: string;
  category: 'Restriction' | 'Injury' | 'Limitation' | 'Emergency Contact' | 'Training Instruction';
  content: string;
  createdBy: string;
  updatedBy: string;
  updatedAt: string;
  history: { date: string; user: string; text: string }[];
}

export interface TrainerCertificationRecord {
  id: string;
  trainerId: string;
  title: string;
  issuer: string;
  issueDate: string;
  expiryDate?: string;
  documentName?: string;
  status: 'Pending Verification' | 'Verified' | 'Rejected' | 'Expired';
  verifiedBy?: string;
}

export interface AlertThresholds {
  noAttendanceDays: number;
  assessmentStaleDays: number;
  ptLowRemaining: number;
}

export interface ExerciseRecord {
  id: string;
  name: string;
  category:
    | 'Chest'
    | 'Back'
    | 'Shoulders'
    | 'Biceps'
    | 'Triceps'
    | 'Legs'
    | 'Abs'
    | 'Cardio'
    | 'Full Body'
    | 'Functional Training'
    | 'Mobility and Stretching';
  targetMuscles: string;
  secondaryMuscles: string;
  equipment: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  instructions: string;
  videoUrl?: string;
  commonMistakes: string;
  safetyNotes: string;
  isCustom?: boolean;
  createdByTrainerId?: string;
}

export interface TrainingSessionRecord {
  id: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  workoutPlanId?: string;
  workoutType: string;
  date: string; // ISO YYYY-MM-DD
  startTime: string; // e.g. "07:00"
  endTime: string; // e.g. "08:00"
  durationMin: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled' | 'Missed';
  exercisesCompleted: WorkoutExerciseItem[];
  notes: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FitnessAssessmentRecord {
  id: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  date: string;
  heightCm: number;
  weightKg: number;
  fitnessGoal: string;
  experience: 'Beginner' | 'Intermediate' | 'Advanced';
  activityLevel: 'Sedentary' | 'Light' | 'Moderate' | 'Very Active';
  measurements: {
    chest: number;
    waist: number;
    hips: number;
    leftArm: number;
    rightArm: number;
    leftThigh: number;
    rightThigh: number;
  };
  notes: string;
}

export interface ExercisePerformanceRecord {
  id: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  exerciseName: string;
  date: string;
  weightKg: number;
  sets: number;
  reps: string;
  restSec: number;
  completed: boolean;
  isPR?: boolean;
  notes?: string;
}

export interface GroupSessionRecord {
  id: string;
  trainerId: string;
  branchId: string;
  name: string;
  category: string;
  date: string;
  startTime: string;
  durationMin: number;
  maxCapacity: number;
  memberIds: string[];
  attendedIds: string[];
  notes: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface TrainerTaskRecord {
  id: string;
  trainerId: string;
  branchId: string;
  title: string;
  description: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Overdue';
}

export interface TrainerScheduleConfig {
  trainerId: string;
  branchId: string;
  workingDays: string[];
  startHour: string;
  endHour: string;
  breakStart: string;
  breakEnd: string;
  pendingChangeRequest?: string;
}

export interface TrainerLeaveRecord {
  id: string;
  trainerId: string;
  trainerName: string;
  branchId: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  reviewedBy?: string;
}

export interface FollowUpRecord {
  id: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  reason: string;
  note: string;
  dueDate: string;
  status: 'Pending' | 'Completed';
  createdAt: string;
}

export interface ProgressReportRecord {
  id: string;
  trainerId: string;
  memberId: string;
  branchId: string;
  title: string;
  createdAt: string;
  status: 'Draft' | 'Approved' | 'Shared';
  summary: string;
  strengthNotes: string;
  attendanceNotes: string;
  attentionAreas: string;
  recommendations: string;
  nextAssessmentDate: string;
}

export interface ReassignmentHistoryRecord {
  id: string;
  memberId: string;
  fromTrainerId: string | null;
  toTrainerId: string | null;
  branchId: string;
  date: string;
  note: string;
}

export interface ProgressRecord {
  id: string;
  memberId: string;
  date: string;
  weightKg: number;
  note: string;
  photoUrl?: string;
  consentGiven?: boolean;
}

export interface MessageRecord {
  id: string;
  fromRole: UserRole;
  fromName: string;
  toId: string;
  text: string;
  sentAt: string;
}

export interface NotificationRecord {
  id: string;
  roleScope: UserRole | 'all';
  branchId?: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
}

export interface OwnerSettingsState {
  profileName: string;
  profileEmail: string;
  profilePhone: string;
  gstNumber: string;
  currency: 'INR';
  notifications: {
    expiryAlerts: boolean;
    birthdayAlerts: boolean;
    paymentReminders: boolean;
    maintenanceAlerts: boolean;
    dailySummary: boolean;
  };
  permissions: {
    adminCanEditPlans: boolean;
    adminCanDeleteMembers: boolean;
    adminCanViewSalaries: boolean;
    trainerCanViewPhone: boolean;
  };
  policy?: ApprovalPolicy;
}

export type CoverageStatus =
  | 'Coverage Required'
  | 'Awaiting Assignment'
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface TrainerCoverageRecord {
  id: string;
  memberId: string;
  sessionId?: string;
  branchId: string;
  originalTrainerId: string;
  replacementTrainerId: string | null;
  startDate: string; // ISO
  endDate: string; // ISO
  reason: string;
  leaveId?: string;
  approvedBy?: string;
  status: CoverageStatus;
  createdAt: string;
}

export type HandoverStatus =
  | 'Handover Pending'
  | 'Handover Submitted'
  | 'Awaiting Acceptance'
  | 'Accepted'
  | 'Completed';

export interface SessionHandoverRecord {
  id: string;
  memberId: string;
  sessionId?: string;
  branchId: string;
  coverageId?: string;
  originalTrainerId: string;
  replacementTrainerId: string | null;
  exercisesCompleted: string;
  exercisesPending: string;
  setsRepsSummary: string;
  weightsUsed: string;
  memberPerformance: string;
  memberFeedback: string;
  nextSteps: string;
  pendingTasks: string;
  status: HandoverStatus;
  date: string;
  acknowledgedAt?: string;
}

export type MemberQueryCategory =
  | 'Workout Clarification'
  | 'Fitness Progress Concern'
  | 'Exercise Technique'
  | 'Attendance Issue'
  | 'Member Behaviour'
  | 'Training Schedule'
  | 'Trainer Coordination'
  | 'Recovery Concern'
  | 'Other';

export type MemberQueryStatus =
  | 'Open'
  | 'Under Review'
  | 'Responded'
  | 'Resolved'
  | 'Closed'
  | 'Escalated';

export interface MemberQueryResponse {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt: string;
}

export interface MemberQueryRecord {
  id: string;
  memberId: string;
  memberName: string;
  branchId: string;
  assignedTrainerId: string | null;
  createdByTrainerId: string;
  createdByTrainerName: string;
  category: MemberQueryCategory;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  attachmentName?: string;
  status: MemberQueryStatus;
  escalatedToAdmin?: boolean;
  resolutionNote?: string;
  responses: MemberQueryResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface MemberComplaintRecord {
  id: string;
  memberId: string;
  memberName: string;
  branchId: string;
  trainerId: string;
  category: string;
  description: string;
  status: 'Open' | 'Under Review' | 'Escalated to Vice Admin' | 'Resolved';
  submittedAt: string;
  resolutionNote?: string;
}

export interface SelfGuidedWorkoutLog {
  id: string;
  memberId: string;
  workoutPlanId?: string;
  title: string;
  date: string; // ISO
  durationMin: number;
  type: 'Self-Guided' | 'Trainer-Supervised';
  exercisesCompleted: { name: string; sets: number; reps: string; weightKg?: number }[];
  feedback?: string;
}

export interface SelfMeasurementRecord {
  id: string;
  memberId: string;
  date: string; // ISO
  weightKg: number;
  heightCm?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  arm?: number;
  thigh?: number;
  bodyFatPct?: number;
  source: 'Member-Entered';
  note?: string;
}

export interface DietMealItem {
  mealType: 'Breakfast' | 'Lunch' | 'Evening Snack' | 'Dinner';
  timing: string;
  preference: 'Vegetarian' | 'Non-Vegetarian' | 'Vegan' | 'Eggetarian';
  region: 'South Indian' | 'North Indian' | 'General';
  foods: string;
  portion: string;
  estCalories: number;
  estProteinG: number;
}

export interface DietPlanRecord {
  id: string;
  memberId: string;
  approvedByTrainerId: string;
  title: string;
  dailyCalorieTarget: number;
  dailyProteinG: number;
  dailyCarbsG: number;
  dailyFatG: number;
  waterTargetLiters: number;
  meals: DietMealItem[];
  updatedAt: string;
}

export interface NutritionLogRecord {
  id: string;
  memberId: string;
  date: string; // ISO
  time: string;
  mealType: 'Breakfast' | 'Lunch' | 'Evening Snack' | 'Dinner';
  foodName: string;
  quantity: string;
  estCalories: number;
  estProteinG: number;
  estCarbsG: number;
  estFatG: number;
  sharedWithTrainer: boolean;
}

export interface WaterIntakeRecord {
  memberId: string;
  date: string; // ISO
  liters: number;
}

export interface AttendanceCorrectionRequest {
  id: string;
  memberId: string;
  branchId: string;
  date: string; // ISO
  claimedTime: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  reviewedBy?: string;
}

export interface MembershipRequestRecord {
  id: string;
  memberId: string;
  branchId: string;
  type: 'Renewal' | 'Extension' | 'Freeze';
  requestedPlanId?: string;
  durationNote: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  reviewedBy?: string;
}

export type SupportTicketCategory =
  | 'Workout Questions'
  | 'Trainer Communication'
  | 'Membership Issues'
  | 'Payment Issues'
  | 'Attendance Corrections'
  | 'Facility Complaints'
  | 'Equipment Issues'
  | 'General Support';

export interface SupportTicketRecord {
  id: string;
  memberId: string;
  memberName: string;
  branchId: string;
  category: SupportTicketCategory;
  priority: 'Low' | 'Medium' | 'High';
  description: string;
  status: 'Open' | 'Under Review' | 'Responded' | 'Resolved' | 'Closed';
  responses: { id: string; sender: string; text: string; createdAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface GmsDatabase {
  users: UserAccount[];
  branches: BranchRecord[];
  plans: MembershipPlan[];
  trainers: TrainerRecord[];
  members: MemberRecord[];
  attendance: AttendanceRecord[];
  trainerAttendance?: TrainerAttendanceRecord[];
  devices: FingerprintDevice[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  salaries: SalaryPaymentRecord[];
  equipment: EquipmentRecord[];
  equipmentCategories?: EquipmentCategoryRecord[];
  equipmentMaintenanceHistory?: EquipmentMaintenanceEntry[];
  equipmentPurchaseHistory?: EquipmentPurchaseEntry[];
  products: ProductServiceRecord[];
  productSales?: ProductSaleRecord[];
  maintenance: MaintenanceRequest[];
  approvalRequests?: ApprovalRequestRecord[];
  dailyClosings?: DailyClosingReportRecord[];
  activityLogs?: ActivityLogRecord[];
  branchTargets?: BranchTargetRecord[];
  whatsappLogs: WhatsAppMessageLog[];
  workoutPlans: WorkoutPlanRecord[];
  exercises?: ExerciseRecord[];
  trainingSessions?: TrainingSessionRecord[];
  fitnessAssessments?: FitnessAssessmentRecord[];
  exercisePerformance?: ExercisePerformanceRecord[];
  groupSessions?: GroupSessionRecord[];
  trainerTasks?: TrainerTaskRecord[];
  trainerSchedules?: TrainerScheduleConfig[];
  trainerLeaves?: TrainerLeaveRecord[];
  followUps?: FollowUpRecord[];
  progressReports?: ProgressReportRecord[];
  reassignmentHistory?: ReassignmentHistoryRecord[];
  memberGoals?: MemberGoalRecord[];
  trainingPackages?: TrainingPackageRecord[];
  workoutPlanVersions?: WorkoutPlanVersionRecord[];
  exerciseSubstitutions?: ExerciseSubstitutionRecord[];
  recoveryRecords?: RecoveryRecord[];
  knowledgeResources?: KnowledgeResourceRecord[];
  memberFeedback?: MemberFeedbackRecord[];
  memberTrainingNotes?: MemberTrainingNoteRecord[];
  trainerCertifications?: TrainerCertificationRecord[];
  alertThresholds?: AlertThresholds;
  trainerCoverages?: TrainerCoverageRecord[];
  sessionHandovers?: SessionHandoverRecord[];
  memberQueries?: MemberQueryRecord[];
  memberComplaints?: MemberComplaintRecord[];
  selfGuidedWorkouts?: SelfGuidedWorkoutLog[];
  selfMeasurements?: SelfMeasurementRecord[];
  dietPlans?: DietPlanRecord[];
  nutritionLogs?: NutritionLogRecord[];
  waterIntakeLogs?: WaterIntakeRecord[];
  attendanceCorrections?: AttendanceCorrectionRequest[];
  membershipRequests?: MembershipRequestRecord[];
  supportTickets?: SupportTicketRecord[];
  savedExerciseIds?: Record<string, string[]>;
  progressPhotoConsent?: Record<string, boolean>;
  progressRecords: ProgressRecord[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  settings: OwnerSettingsState;
}
