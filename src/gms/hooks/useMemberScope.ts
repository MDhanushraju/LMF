import { useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { useGms } from '../GmsContext';
import { todayIso } from '../utils';

/**
 * Strict single-member scope helper for Phase 4 Member Portal.
 * A member can ONLY ever read their own linkedMemberId records.
 * Zero access to other members, internal gym revenue, or private trainer-to-trainer queries.
 */
export function useMemberScope() {
  const { user } = useAuth();
  const { db } = useGms();

  const memberId = user?.linkedMemberId ?? 'LMF001';
  const today = todayIso();

  const member = useMemo(() => db.members.find((m) => m.id === memberId) ?? null, [db.members, memberId]);
  const branch = useMemo(() => db.branches.find((b) => b.id === member?.branchId), [db.branches, member?.branchId]);
  const plan = useMemo(() => db.plans.find((p) => p.id === member?.planId), [db.plans, member?.planId]);
  const trainer = useMemo(
    () => (member?.assignedTrainerId ? db.trainers.find((t) => t.id === member.assignedTrainerId) ?? null : null),
    [db.trainers, member?.assignedTrainerId]
  );

  // Active approved temporary trainer replacement (auto-expires after endDate)
  const activeReplacement = useMemo(() => {
    const cov = (db.trainerCoverages ?? []).find(
      (c) =>
        c.memberId === memberId &&
        c.replacementTrainerId &&
        (c.status === 'Assigned' || c.status === 'In Progress') &&
        today >= c.startDate &&
        today <= c.endDate
    );
    if (!cov) return null;
    const rep = db.trainers.find((t) => t.id === cov.replacementTrainerId) ?? null;
    return rep ? { coverage: cov, trainer: rep } : null;
  }, [db.trainerCoverages, db.trainers, memberId, today]);

  const myWorkouts = useMemo(
    () => db.workoutPlans.filter((w) => w.memberId === memberId && !w.isTemplate),
    [db.workoutPlans, memberId]
  );
  const activeWorkout = useMemo(
    () => myWorkouts.find((w) => w.status === 'Active' || !w.status) ?? null,
    [myWorkouts]
  );

  const mySessions = useMemo(
    () => (db.trainingSessions ?? []).filter((s) => s.memberId === memberId).sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`)),
    [db.trainingSessions, memberId]
  );
  const mySelfWorkouts = useMemo(
    () => (db.selfGuidedWorkouts ?? []).filter((w) => w.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.selfGuidedWorkouts, memberId]
  );
  const myAttendance = useMemo(
    () => db.attendance.filter((a) => a.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.attendance, memberId]
  );
  const myPayments = useMemo(
    () => db.payments.filter((p) => p.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.payments, memberId]
  );
  const myAssessments = useMemo(
    () => (db.fitnessAssessments ?? []).filter((a) => a.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.fitnessAssessments, memberId]
  );
  const mySelfMeasurements = useMemo(
    () => (db.selfMeasurements ?? []).filter((s) => s.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.selfMeasurements, memberId]
  );
  const myProgress = useMemo(
    () => db.progressRecords.filter((p) => p.memberId === memberId).sort((a, b) => a.date.localeCompare(b.date)),
    [db.progressRecords, memberId]
  );
  const myGoals = useMemo(
    () => (db.memberGoals ?? []).filter((g) => g.memberId === memberId),
    [db.memberGoals, memberId]
  );
  const myPackages = useMemo(
    () => (db.trainingPackages ?? []).filter((p) => p.memberId === memberId),
    [db.trainingPackages, memberId]
  );
  const myDietPlan = useMemo(
    () => (db.dietPlans ?? []).find((d) => d.memberId === memberId) ?? null,
    [db.dietPlans, memberId]
  );
  const myNutritionLogs = useMemo(
    () => (db.nutritionLogs ?? []).filter((n) => n.memberId === memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.nutritionLogs, memberId]
  );
  const myMessages = useMemo(
    () => db.messages.filter((m) => m.toId === memberId || m.fromName === member?.fullName),
    [db.messages, memberId, member?.fullName]
  );
  const myTickets = useMemo(
    () => (db.supportTickets ?? []).filter((t) => t.memberId === memberId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.supportTickets, memberId]
  );
  const myNotifications = useMemo(
    () =>
      db.notifications.filter(
        (n) => (n.roleScope === 'member' || n.roleScope === 'all') && (!n.branchId || n.branchId === member?.branchId)
      ),
    [db.notifications, member?.branchId]
  );
  const savedExerciseIds = db.savedExerciseIds?.[memberId] ?? [];
  const photoConsent = Boolean(db.progressPhotoConsent?.[memberId]);

  return {
    memberId,
    member,
    branch,
    plan,
    trainer,
    activeReplacement,
    myWorkouts,
    activeWorkout,
    mySessions,
    mySelfWorkouts,
    myAttendance,
    myPayments,
    myAssessments,
    mySelfMeasurements,
    myProgress,
    myGoals,
    myPackages,
    myDietPlan,
    myNutritionLogs,
    myMessages,
    myTickets,
    myNotifications,
    savedExerciseIds,
    photoConsent,
  };
}
