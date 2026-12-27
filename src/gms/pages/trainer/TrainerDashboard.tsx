import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Calendar,
  CheckCircle2,
  Clock,
  CalendarClock,
  BellRing,
  Dumbbell,
  Play,
  AlertTriangle,
  ArrowUpRight,
  UsersRound,
  UserPlus,
} from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { TrainerAvailabilityStatus } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { KpiCard, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls } from '../../components/UiPrimitives';
import { DashboardStagger, DashboardStaggerItem } from '@/animations/MotionPrimitives';

const AVAILABILITY_OPTIONS: { value: TrainerAvailabilityStatus; tone: 'green' | 'blue' | 'amber' | 'red' | 'grey' }[] = [
  { value: 'Available', tone: 'green' },
  { value: 'Currently Training', tone: 'blue' },
  { value: 'On Break', tone: 'amber' },
  { value: 'On Leave', tone: 'red' },
  { value: 'Unavailable', tone: 'grey' },
];

export function TrainerDashboard() {
  const { db, saveTrainingSession, updateTrainerAvailability } = useGms();
  const { trainerId, trainer, branch, myMembers } = useTrainerScope();
  const navigate = useNavigate();
  const today = todayIso();

  const currentAvail: TrainerAvailabilityStatus = trainer?.availabilityStatus ?? 'Available';
  const sched = (db.trainerSchedules ?? []).find((s) => s.trainerId === trainerId);

  const mySessions = useMemo(
    () => (db.trainingSessions ?? []).filter((s) => s.trainerId === trainerId),
    [db.trainingSessions, trainerId]
  );
  const myPlans = useMemo(
    () => db.workoutPlans.filter((w) => w.trainerId === trainerId && !w.isTemplate),
    [db.workoutPlans, trainerId]
  );
  const myGroups = useMemo(
    () => (db.groupSessions ?? []).filter((g) => g.trainerId === trainerId),
    [db.groupSessions, trainerId]
  );
  const coverageRequests = useMemo(
    () => (db.trainerCoverages ?? []).filter((c) => c.status === 'Coverage Required' || c.status === 'Awaiting Assignment'),
    [db.trainerCoverages]
  );
  const openQueries = useMemo(
    () => (db.memberQueries ?? []).filter((q) => q.status === 'Open' || q.status === 'Under Review'),
    [db.memberQueries]
  );

  const todaySessions = mySessions.filter((s) => s.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const completedSessions = mySessions.filter((s) => s.status === 'Completed');
  const remainingSessions = mySessions.filter((s) => s.status === 'Scheduled' || s.status === 'In Progress');
  const upcomingSessions = mySessions.filter((s) => s.date > today && s.status === 'Scheduled');
  const activeMembers = myMembers.filter((m) => m.status === 'Active');
  const weeklyTrainingHours = Math.round(
    (mySessions.reduce((s, x) => s + (x.durationMin || 60), 0) / 60) * 10
  ) / 10;

  const thresholds = db.alertThresholds ?? { noAttendanceDays: 7, assessmentStaleDays: 30, ptLowRemaining: 3 };

  const alerts = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    const list: { id: string; member: string; text: string; tone: 'amber' | 'red' | 'blue' }[] = [];
    myMembers.forEach((m) => {
      const daysMissed = Math.floor((now.getTime() - new Date(`${m.lastVisitDate}T00:00:00`).getTime()) / 86400000);
      if (daysMissed >= thresholds.noAttendanceDays) {
        list.push({ id: `abs-${m.id}`, member: m.fullName, text: `No attendance for ${daysMissed} days (threshold: ${thresholds.noAttendanceDays}d)`, tone: 'amber' });
      }
      const daysToExp = Math.ceil((new Date(`${m.expiryDate}T00:00:00`).getTime() - now.getTime()) / 86400000);
      if (daysToExp >= 0 && daysToExp <= 15) {
        list.push({ id: `exp-${m.id}`, member: m.fullName, text: `Membership expires in ${daysToExp} days`, tone: 'red' });
      }
      const hasPlan = myPlans.some((p) => p.memberId === m.id && p.status !== 'Archived');
      if (!hasPlan) {
        list.push({ id: `pln-${m.id}`, member: m.fullName, text: 'No active workout plan assigned yet', tone: 'blue' });
      }
      const latestAsm = (db.fitnessAssessments ?? []).filter((a) => a.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];
      if (!latestAsm || Math.floor((now.getTime() - new Date(`${latestAsm.date}T00:00:00`).getTime()) / 86400000) >= thresholds.assessmentStaleDays) {
        list.push({ id: `asm-${m.id}`, member: m.fullName, text: `Fitness assessment overdue (${thresholds.assessmentStaleDays}d)`, tone: 'amber' });
      }
    });
    if (openQueries.length > 0) {
      list.push({ id: 'qry-open', member: `${openQueries.length} Unresolved Member ${openQueries.length === 1 ? 'Query' : 'Queries'}`, text: 'Pending cross-trainer coordination', tone: 'blue' });
    }
    return list;
  }, [myMembers, myPlans, db.fitnessAssessments, openQueries.length, today, thresholds]);

  const recentAssessments = (db.fitnessAssessments ?? []).filter((a) => a.trainerId === trainerId).slice(0, 3);

  const handleStart = (sessionId: string) => {
    const s = mySessions.find((x) => x.id === sessionId);
    if (!s) return;
    saveTrainingSession({ ...s, status: 'In Progress' });
    navigate('/trainer/schedule?tab=sessions');
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${trainer?.id ?? 'TRAINER'} · ${branch?.name ?? 'Branch'}`}
        title={`Good to see you, ${trainer?.name?.split(' ')[0] ?? 'Coach'}`}
        subtitle={`${trainer?.specialization ?? 'Personal Trainer'} · Cross-trainer coordination workspace (financials restricted)`}
      />

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2.5">
        <a href="#trainer-availability" className={btnSecondaryCls}><Clock className="h-4 w-4 text-emerald-400" /> Update Availability</a>
        <Link to="/trainer/members?tab=coverage" className={btnSecondaryCls}><UserPlus className="h-4 w-4 text-[#E32636]" /> Coverage Requests ({coverageRequests.length})</Link>
        <Link to="/trainer/tasks?tab=follow-ups" className={btnSecondaryCls}><BellRing className="h-4 w-4" /> Member Alerts ({alerts.length})</Link>
        <Link to="/trainer/schedule" className={btnPrimaryCls}><Calendar className="h-4 w-4" /> Open Today&apos;s Schedule</Link>
      </div>

      {/* Live Availability & Workload Row */}
      <div id="trainer-availability" className="gms-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#E32636]">Live Trainer Availability</div>
              <div className="text-[18px] font-semibold text-white mt-0.5 flex flex-wrap items-center gap-2.5">
                <span>Current Status:</span>
                <StatusBadge
                  label={currentAvail}
                  tone={AVAILABILITY_OPTIONS.find((o) => o.value === currentAvail)?.tone ?? 'green'}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {AVAILABILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateTrainerAvailability(trainerId, opt.value)}
                  className={`h-9 px-3 rounded-lg text-[12.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    currentAvail === opt.value
                      ? 'bg-[#E32636] border-[#E32636] text-white'
                      : 'bg-white/[0.04] border-white/10 text-[#C4C4C8] hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.value}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[13px] text-[#A0A0A0]">
            Shift: <strong className="text-white">{sched?.startHour ?? '06:00'} – {sched?.endHour ?? '20:00'}</strong>
            {' · '}Break: <strong className="text-amber-300">{sched?.breakStart ?? '12:00'} – {sched?.breakEnd ?? '15:00'}</strong>
            {' · '}Available Slots: <strong className="text-emerald-400">10:00–12:00, 16:00–18:00</strong>
          </div>
        </div>
      </div>

      {/* Workload KPI Grid — Dynamic Staggered Reveal */}
      <DashboardStagger className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DashboardStaggerItem><KpiCard label="Assigned Members" value={myMembers.length} sub={`${activeMembers.length} active`} icon={<Users className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Today's Sessions" value={todaySessions.length} sub={formatDateDMY(today)} icon={<Calendar className="h-5 w-5" />} accent={todaySessions.length > 0} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Completed / Remaining" value={`${completedSessions.length} / ${remainingSessions.length}`} sub="Session progress" icon={<CheckCircle2 className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Weekly Hours" value={`${weeklyTrainingHours}h`} sub={`${myGroups.length} group sessions`} icon={<UsersRound className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Upcoming Sessions" value={upcomingSessions.length} sub="Scheduled ahead" icon={<CalendarClock className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Workout Plans" value={myPlans.length} sub="Active assigned" icon={<Dumbbell className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Coverage Needed" value={coverageRequests.length} sub="Pending Vice Admin" icon={<UserCheck className="h-5 w-5" />} accent={coverageRequests.length > 0} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Open Queries" value={openQueries.length} sub="Cross-trainer" icon={<BellRing className="h-5 w-5" />} /></DashboardStaggerItem>
      </DashboardStagger>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Today's Schedule */}
        <SectionCard
          title="Today's Schedule"
          subtitle="Start a session to log exercises, sets, reps, and handover continuity"
          className="xl:col-span-7"
          action={<Link to="/trainer/schedule" className="text-[13px] font-medium text-[#E32636] hover:text-white inline-flex items-center gap-1">Schedule <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {todaySessions.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No sessions scheduled today.</div>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((s) => {
                const mem = db.members.find((m) => m.id === s.memberId);
                return (
                  <div key={s.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="px-3 py-2 rounded-lg bg-[#E32636]/12 border border-[#E32636]/25 text-center shrink-0">
                        <div className="text-[13.5px] font-bold text-white tabular-nums">{s.startTime}</div>
                        <div className="text-[11px] text-[#A0A0A0]">{s.durationMin}m</div>
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-white text-[15px] truncate">{mem?.fullName ?? s.memberId}</div>
                        <div className="text-[13px] text-[#A0A0A0] truncate">{s.workoutType}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusBadge label={s.status} tone={s.status === 'Completed' ? 'green' : s.status === 'In Progress' ? 'blue' : 'amber'} />
                      {s.status === 'Scheduled' && (
                        <button type="button" onClick={() => handleStart(s.id)} className="h-9 px-3.5 rounded-lg bg-[#E32636] hover:bg-[#cf1e2d] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                          <Play className="h-3.5 w-3.5" /> Start
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        {/* Member Attention Alerts */}
        <SectionCard title="Member Attention Alerts" subtitle="Configurable thresholds — no attendance, overdue assessments & queries" className="xl:col-span-5">
          {alerts.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">All members are on track.</div>
          ) : (
            <div className="space-y-3">
              {alerts.map((a) => (
                <div key={a.id} className="gms-well rounded-xl p-3.5 flex items-start gap-3">
                  <AlertTriangle className={`h-4.5 w-4.5 mt-0.5 shrink-0 ${a.tone === 'red' ? 'text-[#E32636]' : a.tone === 'amber' ? 'text-amber-400' : 'text-sky-400'}`} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-white">{a.member}</div>
                    <div className="text-[12.5px] text-[#A0A0A0]">{a.text}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Assigned Members Snapshot + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title="My Assigned Members"
          className="xl:col-span-8"
          action={<Link to="/trainer/members" className="text-[13px] font-medium text-[#E32636] hover:text-white inline-flex items-center gap-1">Member Directory <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {myMembers.map((m) => (
              <div key={m.id} className="gms-well rounded-xl p-4 flex flex-col justify-between gap-3.5">
                <div className="flex items-center gap-3">
                  <span className="h-11 w-11 rounded-xl bg-[#E32636]/15 border border-[#E32636]/30 text-[#ff6b78] font-bold text-[13px] flex items-center justify-center shrink-0">
                    {m.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{m.fullName}</div>
                    <div className="text-[12px] text-[#8E8E93] truncate">{m.fitnessGoal}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[12.5px] text-[#A0A0A0]">
                  <span>Weight: <strong className="text-white">{m.weightKg} kg</strong></span>
                  <StatusBadge label={m.status} tone={m.status === 'Active' ? 'green' : 'red'} />
                </div>
                <Link to={`/trainer/members/${m.id}`} className={`${btnSecondaryCls} h-9 text-[13px]`}>View Profile</Link>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Recent Coaching Activity" className="xl:col-span-4">
          <div className="space-y-3 text-[13.5px]">
            {completedSessions.slice(0, 2).map((s) => (
              <div key={s.id} className="gms-well p-3 rounded-xl">
                <div className="font-semibold text-white">Completed: {s.workoutType}</div>
                <div className="text-[12px] text-[#8E8E93]">{db.members.find((m) => m.id === s.memberId)?.fullName} · {formatDateDMY(s.date)}</div>
              </div>
            ))}
            {recentAssessments.slice(0, 2).map((a) => (
              <div key={a.id} className="gms-well p-3 rounded-xl">
                <div className="font-semibold text-white">Fitness Assessment</div>
                <div className="text-[12px] text-[#8E8E93]">{db.members.find((m) => m.id === a.memberId)?.fullName} · {a.weightKg} kg · {formatDateDMY(a.date)}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
