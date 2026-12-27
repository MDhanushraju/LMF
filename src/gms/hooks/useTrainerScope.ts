import { useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';
import { todayIso } from '../utils';

export type MemberRelation = 'MY_MEMBER' | 'COVERING' | 'OTHER_TRAINER' | 'UNASSIGNED';

/**
 * Shared trainer-scope helper supporting:
 * - Global member training visibility across authorised branches (read-only by default for others' members)
 * - Permanent ownership separation vs time-bound temporary coverage (auto-expires after endDate)
 * - Zero revenue, gym expense, or member payment figures exposed
 */
export function useTrainerScope() {
  const { user } = useAuth();
  const { db } = useGms();

  const trainerId = user?.linkedTrainerId ?? 'TR-001';
  const today = todayIso();

  const trainer = useMemo(() => db.trainers.find((t) => t.id === trainerId), [db.trainers, trainerId]);
  const branch = useMemo(() => db.branches.find((b) => b.id === (trainer?.branchId ?? user?.branchId)), [db.branches, trainer, user]);

  // Global member directory across branches for cross-trainer coordination (no financial fields shown)
  const allMembers = db.members;
  const myMembers = useMemo(
    () => db.members.filter((m) => m.assignedTrainerId === trainerId),
    [db.members, trainerId]
  );
  const myMemberIds = useMemo(() => new Set(myMembers.map((m) => m.id)), [myMembers]);

  // Active temporary coverage windows — automatically expire when today > endDate
  const activeCoverages = useMemo(
    () =>
      (db.trainerCoverages ?? []).filter(
        (c) =>
          c.replacementTrainerId === trainerId &&
          (c.status === 'Assigned' || c.status === 'In Progress') &&
          today >= c.startDate &&
          today <= c.endDate
      ),
    [db.trainerCoverages, trainerId, today]
  );

  const coveringMemberIds = useMemo(
    () => new Set(activeCoverages.map((c) => c.memberId)),
    [activeCoverages]
  );

  const getMemberRelation = (memberId: string): MemberRelation => {
    const m = db.members.find((x) => x.id === memberId);
    if (!m || !m.assignedTrainerId) return 'UNASSIGNED';
    if (m.assignedTrainerId === trainerId) return 'MY_MEMBER';
    if (coveringMemberIds.has(memberId)) return 'COVERING';
    return 'OTHER_TRAINER';
  };

  const getActiveCoverage = (memberId: string) =>
    activeCoverages.find((c) => c.memberId === memberId) ?? null;

  return {
    trainerId,
    trainer,
    branch,
    branchId: trainer?.branchId ?? user?.branchId ?? 'BR-KMN',
    allMembers,
    myMembers,
    myMemberIds,
    activeCoverages,
    coveringMemberIds,
    getMemberRelation,
    getActiveCoverage,
    canViewMemberTraining: (memberId: string) => db.members.some((m) => m.id === memberId),
    canEditMember: (memberId: string) => myMemberIds.has(memberId) || coveringMemberIds.has(memberId),
    // Backwards compatible alias used across existing Trainer pages for permanent roster ownership
    canAccessMember: (memberId: string) => db.members.some((m) => m.id === memberId),
  };
}
