import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { GateTransitionProvider } from '@/components/GateTransition';
import { Welcome } from '@/pages/Welcome';
import { Home } from '@/pages/Home';
import { Login } from '@/pages/Login';
import { GmsProvider } from '@/gms/GmsContext';
import { AuthProvider } from '@/gms/AuthContext';
import { ProtectedRoute } from '@/gms/ProtectedRoute';
import { OwnerLayout } from '@/gms/components/OwnerLayout';
import { AdminLayout } from '@/gms/components/AdminLayout';
import { TrainerLayout } from '@/gms/components/TrainerLayout';
import { MemberLayout } from '@/gms/components/MemberLayout';
import { OwnerDashboard } from '@/gms/pages/owner/OwnerDashboard';
import { BranchManagement } from '@/gms/pages/owner/BranchManagement';
import { MemberManagement } from '@/gms/pages/owner/MemberManagement';
import { MemberProfile } from '@/gms/pages/owner/MemberProfile';
import { TrainerManagement } from '@/gms/pages/owner/TrainerManagement';
import { TrainerProfile } from '@/gms/pages/owner/TrainerProfile';
import { MembershipPlans } from '@/gms/pages/owner/MembershipPlans';
import { AttendanceManagement } from '@/gms/pages/owner/AttendanceManagement';
import { PaymentsRevenue } from '@/gms/pages/owner/PaymentsRevenue';
import { ExpensesPage } from '@/gms/pages/owner/ExpensesPage';
import { TrainerSalaries } from '@/gms/pages/owner/TrainerSalaries';
import { EquipmentManagement } from '@/gms/pages/owner/EquipmentManagement';
import { ProductsServices } from '@/gms/pages/owner/ProductsServices';
import { MaintenanceRequests } from '@/gms/pages/owner/MaintenanceRequests';
import { WhatsAppManagement } from '@/gms/pages/owner/WhatsAppManagement';
import { BirthdayReminders } from '@/gms/pages/owner/BirthdayReminders';
import { ReportsAnalytics } from '@/gms/pages/owner/ReportsAnalytics';
import { OwnerSettings } from '@/gms/pages/owner/OwnerSettings';
import { OwnerApprovalsCenter } from '@/gms/pages/owner/OwnerApprovalsCenter';
import { AdminDashboard } from '@/gms/pages/admin/AdminDashboard';
import { AdminMembers } from '@/gms/pages/admin/AdminMembers';
import { AdminTrainers } from '@/gms/pages/admin/AdminTrainers';
import { AdminAttendance } from '@/gms/pages/admin/AdminAttendance';
import { AdminMemberships } from '@/gms/pages/admin/AdminMemberships';
import { AdminPayments } from '@/gms/pages/admin/AdminPayments';
import { AdminExpenses } from '@/gms/pages/admin/AdminExpenses';
import { AdminSalaries } from '@/gms/pages/admin/AdminSalaries';
import { AdminProducts } from '@/gms/pages/admin/AdminProducts';
import { AdminMaintenance } from '@/gms/pages/admin/AdminMaintenance';
import { AdminWhatsApp } from '@/gms/pages/admin/AdminWhatsApp';
import { AdminBirthdays } from '@/gms/pages/admin/AdminBirthdays';
import { AdminDailyClosing } from '@/gms/pages/admin/AdminDailyClosing';
import { AdminApprovals } from '@/gms/pages/admin/AdminApprovals';
import { AdminReports } from '@/gms/pages/admin/AdminReports';
import { AdminActivityLogs } from '@/gms/pages/admin/AdminActivityLogs';
import { AdminProfile } from '@/gms/pages/admin/AdminProfile';
import { AdminSettings } from '@/gms/pages/admin/AdminSettings';
import { AdminMemberProfileGuard, AdminTrainerProfileGuard } from '@/gms/pages/admin/BranchAccessGuard';
import { TrainerDashboard } from '@/gms/pages/trainer/TrainerDashboard';
import { TrainerMembers } from '@/gms/pages/trainer/TrainerMembers';
import { TrainerMemberDetail } from '@/gms/pages/trainer/TrainerMemberDetail';
import { TrainerWorkoutsPage } from '@/gms/pages/trainer/TrainerWorkoutsPage';
import { TrainerSchedulePage } from '@/gms/pages/trainer/TrainerSchedulePage';
import { TrainerTasksPage } from '@/gms/pages/trainer/TrainerTasksPage';
import { TrainerPerformancePage } from '@/gms/pages/trainer/TrainerPerformancePage';
import { TrainerCommunicationPage } from '@/gms/pages/trainer/TrainerCommunicationPage';
import { TrainerAccountPage } from '@/gms/pages/trainer/TrainerAccountPage';
import { TrainerWorkload } from '@/gms/pages/trainer/TrainerWorkload';
import { WorkoutQrView } from '@/gms/pages/WorkoutQrView';
import { MemberDashboard } from '@/gms/pages/member/MemberDashboard';
import { MemberWorkouts } from '@/gms/pages/member/MemberWorkouts';
import { MemberSchedule } from '@/gms/pages/member/MemberSchedule';
import { MemberProgress } from '@/gms/pages/member/MemberProgress';
import { MemberAttendance } from '@/gms/pages/member/MemberAttendance';
import { MemberNutrition } from '@/gms/pages/member/MemberNutrition';
import { MemberMembership } from '@/gms/pages/member/MemberMembership';
import { MemberAccount } from '@/gms/pages/member/MemberAccount';

function OwnerShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['owner']}>
      <OwnerLayout>{children}</OwnerLayout>
    </ProtectedRoute>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
}

function TrainerShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['trainer']}>
      <TrainerLayout>{children}</TrainerLayout>
    </ProtectedRoute>
  );
}

function MemberShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRoles={['member']}>
      <MemberLayout>{children}</MemberLayout>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <GmsProvider>
        <AuthProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <GateTransitionProvider>
              <Routes>
              {/* Entry Welcome Screen (bypasses directly to dashboard when authenticated) */}
              <Route path="/" element={<Welcome />} />
              <Route path="/welcome" element={<Welcome />} />

              {/* Public introduction / landing website */}
              <Route path="/explore" element={<Home />} />
              <Route path="/home" element={<Navigate to="/explore" replace />} />

            {/* Unified role-based login */}
            <Route path="/login" element={<Login />} />

            {/* Phase 1: Owner / Main Admin */}
            <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />
            <Route path="/owner/dashboard" element={<OwnerShell><OwnerDashboard /></OwnerShell>} />
            <Route path="/owner/branches" element={<OwnerShell><BranchManagement /></OwnerShell>} />
            <Route path="/owner/members" element={<OwnerShell><MemberManagement /></OwnerShell>} />
            <Route path="/owner/members/:id" element={<OwnerShell><MemberProfile /></OwnerShell>} />
            <Route path="/owner/trainers" element={<OwnerShell><TrainerManagement /></OwnerShell>} />
            <Route path="/owner/trainers/:id" element={<OwnerShell><TrainerProfile /></OwnerShell>} />
            <Route path="/owner/plans" element={<OwnerShell><MembershipPlans /></OwnerShell>} />
            <Route path="/owner/attendance" element={<OwnerShell><AttendanceManagement /></OwnerShell>} />
            <Route path="/owner/payments" element={<OwnerShell><PaymentsRevenue /></OwnerShell>} />
            <Route path="/owner/expenses" element={<OwnerShell><ExpensesPage /></OwnerShell>} />
            <Route path="/owner/salaries" element={<OwnerShell><TrainerSalaries /></OwnerShell>} />
            <Route path="/owner/equipment" element={<OwnerShell><EquipmentManagement /></OwnerShell>} />
            <Route path="/owner/products" element={<OwnerShell><ProductsServices /></OwnerShell>} />
            <Route path="/owner/maintenance" element={<OwnerShell><MaintenanceRequests /></OwnerShell>} />
            <Route path="/owner/whatsapp" element={<OwnerShell><WhatsAppManagement /></OwnerShell>} />
            <Route path="/owner/birthdays" element={<OwnerShell><BirthdayReminders /></OwnerShell>} />
            <Route path="/owner/reports" element={<OwnerShell><ReportsAnalytics /></OwnerShell>} />
            <Route path="/owner/approvals" element={<OwnerShell><OwnerApprovalsCenter /></OwnerShell>} />
            <Route path="/owner/settings" element={<OwnerShell><OwnerSettings /></OwnerShell>} />

            {/* Phase 2: Vice Admin / Branch Admin (strictly branch-scoped) */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminShell><AdminDashboard /></AdminShell>} />
            <Route path="/admin/members" element={<AdminShell><AdminMembers /></AdminShell>} />
            <Route path="/admin/members/:id" element={<AdminShell><AdminMemberProfileGuard /></AdminShell>} />
            <Route path="/admin/trainers" element={<AdminShell><AdminTrainers /></AdminShell>} />
            <Route path="/admin/trainers/:id" element={<AdminShell><AdminTrainerProfileGuard /></AdminShell>} />
            <Route path="/admin/workload" element={<AdminShell><TrainerWorkload /></AdminShell>} />
            <Route path="/admin/attendance" element={<AdminShell><AdminAttendance /></AdminShell>} />
            <Route path="/admin/memberships" element={<AdminShell><AdminMemberships /></AdminShell>} />
            <Route path="/admin/payments" element={<AdminShell><AdminPayments /></AdminShell>} />
            <Route path="/admin/expenses" element={<AdminShell><AdminExpenses /></AdminShell>} />
            <Route path="/admin/salaries" element={<AdminShell><AdminSalaries /></AdminShell>} />
            <Route path="/admin/equipment" element={<AdminShell><EquipmentManagement /></AdminShell>} />
            <Route path="/admin/products" element={<AdminShell><AdminProducts /></AdminShell>} />
            <Route path="/admin/maintenance" element={<AdminShell><AdminMaintenance /></AdminShell>} />
            <Route path="/admin/whatsapp" element={<AdminShell><AdminWhatsApp /></AdminShell>} />
            <Route path="/admin/birthdays" element={<AdminShell><AdminBirthdays /></AdminShell>} />
            <Route path="/admin/daily-closing" element={<AdminShell><AdminDailyClosing /></AdminShell>} />
            <Route path="/admin/approvals" element={<AdminShell><AdminApprovals /></AdminShell>} />
            <Route path="/admin/reports" element={<AdminShell><AdminReports /></AdminShell>} />
            <Route path="/admin/activity-logs" element={<AdminShell><AdminActivityLogs /></AdminShell>} />
            <Route path="/admin/profile" element={<AdminShell><AdminProfile /></AdminShell>} />
            <Route path="/admin/settings" element={<AdminShell><AdminSettings /></AdminShell>} />

            {/* Phase 3: Trainer Workspace — Consolidated 8-Page Architecture (strictly assigned-member scoped) */}
            <Route path="/trainer" element={<Navigate to="/trainer/dashboard" replace />} />
            <Route path="/trainer/dashboard" element={<TrainerShell><TrainerDashboard /></TrainerShell>} />
            <Route path="/trainer/members" element={<TrainerShell><TrainerMembers /></TrainerShell>} />
            <Route path="/trainer/members/:id" element={<TrainerShell><TrainerMemberDetail /></TrainerShell>} />
            <Route path="/trainer/workouts" element={<TrainerShell><TrainerWorkoutsPage /></TrainerShell>} />
            <Route path="/trainer/schedule" element={<TrainerShell><TrainerSchedulePage /></TrainerShell>} />
            <Route path="/trainer/tasks" element={<TrainerShell><TrainerTasksPage /></TrainerShell>} />
            <Route path="/trainer/performance" element={<TrainerShell><TrainerPerformancePage /></TrainerShell>} />
            <Route path="/trainer/communication" element={<TrainerShell><TrainerCommunicationPage /></TrainerShell>} />
            <Route path="/trainer/account" element={<TrainerShell><TrainerAccountPage /></TrainerShell>} />

            {/* Backward-compatible redirects for consolidated Trainer sub-routes */}
            <Route path="/trainer/packages" element={<Navigate to="/trainer/members" replace />} />
            <Route path="/trainer/assessments" element={<Navigate to="/trainer/members" replace />} />
            <Route path="/trainer/progress" element={<Navigate to="/trainer/performance?tab=members" replace />} />
            <Route path="/trainer/follow-ups" element={<Navigate to="/trainer/tasks?tab=follow-ups" replace />} />
            <Route path="/trainer/calendar" element={<Navigate to="/trainer/schedule" replace />} />
            <Route path="/trainer/plans" element={<Navigate to="/trainer/workouts?tab=plans" replace />} />
            <Route path="/trainer/exercises" element={<Navigate to="/trainer/workouts?tab=exercises" replace />} />
            <Route path="/trainer/groups" element={<Navigate to="/trainer/schedule?tab=groups" replace />} />
            <Route path="/trainer/sessions" element={<Navigate to="/trainer/schedule?tab=sessions" replace />} />
            <Route path="/trainer/knowledge" element={<Navigate to="/trainer/workouts?tab=knowledge" replace />} />
            <Route path="/trainer/ai-tools" element={<Navigate to="/trainer/workouts?tab=ai" replace />} />
            <Route path="/trainer/leaves" element={<Navigate to="/trainer/tasks?tab=leaves" replace />} />
            <Route path="/trainer/messages" element={<Navigate to="/trainer/communication?tab=messages" replace />} />
            <Route path="/trainer/notifications" element={<Navigate to="/trainer/communication?tab=notifications" replace />} />
            <Route path="/trainer/workload" element={<Navigate to="/trainer/performance?tab=my" replace />} />
            <Route path="/trainer/feedback" element={<Navigate to="/trainer/performance?tab=feedback" replace />} />
            <Route path="/trainer/payments" element={<Navigate to="/trainer/account?tab=payments" replace />} />
            <Route path="/trainer/profile" element={<Navigate to="/trainer/account?tab=profile" replace />} />
            <Route path="/trainer/settings" element={<Navigate to="/trainer/account?tab=settings" replace />} />

            {/* Auth-verified Workout QR code view */}
            <Route path="/workout/:qrToken" element={<WorkoutQrView />} />

            {/* Phase 4: Member Self-Service Portal — 8 Primary Pages (strictly single-member scoped) */}
            <Route path="/member" element={<Navigate to="/member/dashboard" replace />} />
            <Route path="/member/dashboard" element={<MemberShell><MemberDashboard /></MemberShell>} />
            <Route path="/member/workouts" element={<MemberShell><MemberWorkouts /></MemberShell>} />
            <Route path="/member/schedule" element={<MemberShell><MemberSchedule /></MemberShell>} />
            <Route path="/member/progress" element={<MemberShell><MemberProgress /></MemberShell>} />
            <Route path="/member/attendance" element={<MemberShell><MemberAttendance /></MemberShell>} />
            <Route path="/member/nutrition" element={<MemberShell><MemberNutrition /></MemberShell>} />
            <Route path="/member/membership" element={<MemberShell><MemberMembership /></MemberShell>} />
            <Route path="/member/account" element={<MemberShell><MemberAccount /></MemberShell>} />

            <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </GateTransitionProvider>
          </BrowserRouter>
      </AuthProvider>
    </GmsProvider>
    </MotionConfig>
  );
}

export default App;
