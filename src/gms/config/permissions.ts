import type { OwnerSettingsState, UserRole } from '../types';

export interface RoleCapabilities {
  canViewAllBranches: boolean;
  canManageBranches: boolean;
  canEditPlans: boolean;
  canDeleteMembers: boolean;
  canViewSalaries: boolean;
  canViewMemberPhone: boolean;
  canManageMaintenance: boolean;
  canSendWhatsAppBroadcast: boolean;
}

/**
 * Resolves effective permissions for any role using Owner Settings flags.
 * Ready for Phase 2 (Vice Admin), Phase 3 (Trainer), and Phase 4 (Member).
 */
export function resolveCapabilities(
  role: UserRole,
  ownerPermissions: OwnerSettingsState['permissions']
): RoleCapabilities {
  switch (role) {
    case 'owner':
      return {
        canViewAllBranches: true,
        canManageBranches: true,
        canEditPlans: true,
        canDeleteMembers: true,
        canViewSalaries: true,
        canViewMemberPhone: true,
        canManageMaintenance: true,
        canSendWhatsAppBroadcast: true,
      };
    case 'admin':
      return {
        canViewAllBranches: false,
        canManageBranches: false,
        canEditPlans: ownerPermissions.adminCanEditPlans,
        canDeleteMembers: ownerPermissions.adminCanDeleteMembers,
        canViewSalaries: ownerPermissions.adminCanViewSalaries,
        canViewMemberPhone: true,
        canManageMaintenance: true,
        canSendWhatsAppBroadcast: false,
      };
    case 'trainer':
      return {
        canViewAllBranches: false,
        canManageBranches: false,
        canEditPlans: false,
        canDeleteMembers: false,
        canViewSalaries: false,
        canViewMemberPhone: ownerPermissions.trainerCanViewPhone,
        canManageMaintenance: false,
        canSendWhatsAppBroadcast: false,
      };
    case 'member':
      return {
        canViewAllBranches: false,
        canManageBranches: false,
        canEditPlans: false,
        canDeleteMembers: false,
        canViewSalaries: false,
        canViewMemberPhone: false,
        canManageMaintenance: false,
        canSendWhatsAppBroadcast: false,
      };
  }
}

/** Exact planned route map for Phase 2: Vice Admin / Branch Admin (not implemented yet). */
export const PHASE_2_ADMIN_ROUTES = [
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Members', path: '/admin/members' },
  { label: 'Trainers', path: '/admin/trainers' },
  { label: 'Attendance', path: '/admin/attendance' },
  { label: 'Membership Plans', path: '/admin/plans' },
  { label: 'Payments', path: '/admin/payments' },
  { label: 'Expenses', path: '/admin/expenses' },
  { label: 'Equipment', path: '/admin/equipment' },
  { label: 'Products', path: '/admin/products' },
  { label: 'Services', path: '/admin/services' },
  { label: 'Maintenance', path: '/admin/maintenance' },
  { label: 'Electrical Repairs', path: '/admin/electrical-repairs' },
  { label: 'Birthday Reminders', path: '/admin/birthdays' },
  { label: 'Reports', path: '/admin/reports' },
  { label: 'Settings', path: '/admin/settings' },
] as const;
