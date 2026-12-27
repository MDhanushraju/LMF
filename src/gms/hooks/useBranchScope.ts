import { useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';
import type { BranchRecord, UserRole } from '../types';

export interface BranchScope {
  role: UserRole | null;
  isOwner: boolean;
  isBranchAdmin: boolean;
  /** Non-null for Vice Admin, Trainer, and Member — locks queries to one branch. */
  lockedBranchId: string | null;
  accessibleBranches: BranchRecord[];
  /** Filters any branch-owned collection (`{ branchId: string }`) to the active user's allowed scope. */
  scopeRecords: <T extends { branchId: string }>(records: T[], requestedBranchId?: string) => T[];
  /** Returns true if the current user can read or mutate data belonging to `branchId`. */
  canAccessBranch: (branchId: string) => boolean;
}

/**
 * Centralized multi-branch access helper shared across Phase 1 (Owner),
 * Phase 2 (Vice Admin), Phase 3 (Trainer), and Phase 4 (Member).
 *
 * NOTE: In production with Express + MongoDB Atlas, the exact same `branchId`
 * check MUST be enforced server-side in auth middleware and query filters.
 */
export function useBranchScope(): BranchScope {
  const { user } = useAuth();
  const { db } = useGms();

  const isOwner = user?.role === 'owner';
  const isBranchAdmin = user?.role === 'admin';
  const lockedBranchId = isOwner ? null : user?.branchId ?? null;

  const accessibleBranches = useMemo(() => {
    if (!user) return [];
    if (isOwner) return db.branches;
    return db.branches.filter((b) => b.id === lockedBranchId);
  }, [user, isOwner, db.branches, lockedBranchId]);

  const canAccessBranch = (branchId: string) => {
    if (!user) return false;
    if (isOwner) return true;
    return lockedBranchId === branchId;
  };

  const scopeRecords = <T extends { branchId: string }>(
    records: T[],
    requestedBranchId?: string
  ): T[] => {
    if (!user) return [];
    if (isOwner) {
      if (!requestedBranchId || requestedBranchId === 'ALL') return records;
      return records.filter((r) => r.branchId === requestedBranchId);
    }
    return records.filter((r) => r.branchId === lockedBranchId);
  };

  return {
    role: user?.role ?? null,
    isOwner,
    isBranchAdmin,
    lockedBranchId,
    accessibleBranches,
    scopeRecords,
    canAccessBranch,
  };
}
