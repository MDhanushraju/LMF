import { useMemo } from 'react';
import { Users, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { todayIso } from '../../utils';
import { KpiCard, PageHeader, SectionCard } from '../../components/UiPrimitives';

const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

/**
 * Shared Workload Distribution view:
 * - Trainers see ONLY their own workload metrics.
 * - Vice Admins / Owners see branch-wide trainer workload comparison.
 */
export function TrainerWorkload({ embedded = false }: { embedded?: boolean } = {}) {
  const { db } = useGms();
  const { user } = useAuth();
  const { lockedBranchId, isOwner } = useBranchScope();
  const today = todayIso();

  const visibleTrainers = useMemo(() => {
    if (user?.role === 'trainer') return db.trainers.filter((t) => t.id === user.linkedTrainerId);
    if (isOwner) return db.trainers;
    return db.trainers.filter((t) => t.branchId === lockedBranchId);
  }, [db.trainers, user, isOwner, lockedBranchId]);

  const rows = useMemo(
    () =>
      visibleTrainers.map((t) => {
        const assigned = db.members.filter((m) => m.assignedTrainerId === t.id);
        const sessions = (db.trainingSessions ?? []).filter((s) => s.trainerId === t.id);
        const completed = sessions.filter((s) => s.status === 'Completed').length;
        const upcoming = sessions.filter((s) => s.date >= today && s.status === 'Scheduled').length;
        const sched = (db.trainerSchedules ?? []).find((sc) => sc.trainerId === t.id);
        return {
          trainer: t,
          name: t.name,
          Assigned: assigned.length,
          Active: assigned.filter((m) => m.status === 'Active').length,
          Completed: completed,
          Upcoming: upcoming,
          hoursLabel: sched ? `${sched.startHour}–${sched.endHour}` : '06:00–20:00',
        };
      }),
    [visibleTrainers, db.members, db.trainingSessions, db.trainerSchedules, today]
  );

  const totalMembers = rows.reduce((s, r) => s + r.Assigned, 0);
  const totalCompleted = rows.reduce((s, r) => s + r.Completed, 0);
  const totalUpcoming = rows.reduce((s, r) => s + r.Upcoming, 0);
  const ratio = rows.length > 0 ? (totalMembers / rows.length).toFixed(1) : '0';

  return (
    <div className="space-y-6 w-full">
      {!embedded && (
        <PageHeader
          eyebrow={user?.role === 'trainer' ? 'Personal Capacity' : 'Branch Distribution'}
          title="Trainer Workload"
          subtitle={
            user?.role === 'trainer'
              ? 'Your assigned member ratio, completed & upcoming training sessions, and shift hours.'
              : 'Compare assigned members and session counts across trainers to balance branch workload fairly.'
          }
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Assigned Members" value={totalMembers} sub={`${rows.length} ${rows.length === 1 ? 'trainer' : 'trainers'}`} icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Member-to-Trainer Ratio" value={`${ratio} : 1`} sub="Average load" icon={<Clock className="h-5 w-5" />} />
        <KpiCard label="Sessions Completed" value={totalCompleted} sub="Recorded total" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiCard label="Upcoming Sessions" value={totalUpcoming} sub="Scheduled ahead" icon={<Calendar className="h-5 w-5" />} />
      </div>

      <SectionCard title="Workload Comparison Chart" subtitle="Assigned members vs completed & upcoming sessions">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} barGap={12}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="name" stroke="#8E8E93" fontSize={12.5} />
              <YAxis stroke="#8E8E93" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: '13px' }} />
              <Bar dataKey="Assigned" fill="#E32636" radius={[6, 6, 0, 0]} maxBarSize={68} />
              <Bar dataKey="Completed" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={68} />
              <Bar dataKey="Upcoming" fill="#38BDF8" radius={[6, 6, 0, 0]} maxBarSize={68} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
    </div>
  );
}
