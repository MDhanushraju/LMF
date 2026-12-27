import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Dumbbell,
  CheckCircle2,
  Flame,
  Calendar,
  CreditCard,
  Play,
  TrendingUp,
  MessageSquare,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, todayIso } from '../../utils';
import { KpiCard, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls } from '../../components/UiPrimitives';
import { DashboardStagger, DashboardStaggerItem } from '@/animations/MotionPrimitives';

const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function MemberDashboard() {
  const {
    member,
    branch,
    trainer,
    activeReplacement,
    activeWorkout,
    mySessions,
    mySelfWorkouts,
    myAttendance,
    myProgress,
    myNotifications,
  } = useMemberScope();

  const today = todayIso();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const daysToExpiry = member
    ? Math.ceil((new Date(`${member.expiryDate}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000)
    : 0;

  const monthAtt = myAttendance.filter((a) => a.date.startsWith(today.slice(0, 7))).length;
  const weekStart = new Date(`${today}T00:00:00`);
  weekStart.setDate(weekStart.getDate() - 7);
  const weekWorkouts =
    mySelfWorkouts.filter((w) => new Date(`${w.date}T00:00:00`) >= weekStart).length +
    mySessions.filter((s) => s.status === 'Completed' && new Date(`${s.date}T00:00:00`) >= weekStart).length;

  const upcomingSessions = mySessions
    .filter((s) => s.date >= today && (s.status === 'Scheduled' || s.status === 'In Progress'))
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  const nextSession = upcomingSessions[0] ?? null;

  const weightData = useMemo(
    () => myProgress.map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), weight: p.weightKg })),
    [myProgress]
  );
  const prevWeight = myProgress.length >= 2 ? myProgress[myProgress.length - 2].weightKg : null;
  const weightDelta = prevWeight !== null && member ? Number((member.weightKg - prevWeight).toFixed(1)) : null;

  // Dynamic workout streak based on recorded active dates
  const streak = useMemo(() => {
    const dates = new Set([...myAttendance.map((a) => a.date), ...mySelfWorkouts.map((w) => w.date)]);
    let count = 0;
    const d = new Date(`${today}T00:00:00`);
    while (count < 30) {
      const iso = d.toISOString().slice(0, 10);
      if (dates.has(iso)) {
        count++;
        d.setDate(d.getDate() - 1);
      } else if (count === 0) {
        d.setDate(d.getDate() - 1);
        if (!dates.has(d.toISOString().slice(0, 10))) break;
      } else {
        break;
      }
    }
    return count;
  }, [myAttendance, mySelfWorkouts, today]);

  if (!member) return null;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${member.id} · ${branch?.name ?? 'LMF Club'} · ${member.fitnessGoal}`}
        title={`${greeting}, ${member.fullName.split(' ')[0]}`}
        subtitle="Your fitness journey continues. Let's make today count."
      />

      {/* Contextual Personalisation Banners */}
      {member.status !== 'Active' && (
        <div className="p-4 rounded-2xl bg-[#E32636]/14 border border-[#E32636]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[14px] text-[#ff6b78]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>Your membership has expired ({formatDateDMY(member.expiryDate)}). Renew to keep booking sessions.</span>
          </div>
          <Link to="/member/membership?tab=renewals" className={btnPrimaryCls}>Request Renewal</Link>
        </div>
      )}

      {!trainer && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/30 flex items-center gap-3 text-[14px] text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>No trainer currently assigned. Visit front desk or raise a support ticket to get matched with a coach.</span>
        </div>
      )}

      {activeReplacement && (
        <div className="p-4 rounded-2xl bg-sky-500/12 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3 text-[14px] text-sky-200">
          <span>
            Trainer coverage active: <strong>{activeReplacement.trainer.name}</strong> is temporarily covering while {trainer?.name} is away ({formatDateDMY(activeReplacement.coverage.startDate)} → {formatDateDMY(activeReplacement.coverage.endDate)}).
          </span>
          <Link to="/member/account?tab=trainer" className="text-white font-semibold underline">View Details</Link>
        </div>
      )}

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2.5">
        <Link to="/member/workouts" className={btnPrimaryCls}><Play className="h-4 w-4" /> Start Workout</Link>
        <Link to="/member/progress" className={btnSecondaryCls}><TrendingUp className="h-4 w-4" /> View Progress</Link>
        <Link to="/member/schedule" className={btnSecondaryCls}><Calendar className="h-4 w-4" /> Book Session</Link>
        <Link to="/member/account?tab=trainer" className={btnSecondaryCls}><MessageSquare className="h-4 w-4" /> Contact Trainer</Link>
      </div>

      {/* 6 Personal KPI Cards — Fluid Staggered Reveal */}
      <DashboardStagger className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <DashboardStaggerItem><KpiCard
          label="Current Weight"
          value={`${member.weightKg} kg`}
          sub={weightDelta !== null ? `${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg vs prev` : `Target ${member.targetWeightKg} kg`}
          icon={<Scale className="h-5 w-5" />}
        /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Weekly Workouts" value={weekWorkouts} sub="Completed last 7d" icon={<Dumbbell className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Monthly Attendance" value={monthAtt} sub={`${member.totalVisits} total visits`} icon={<CheckCircle2 className="h-5 w-5" />} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard label="Workout Streak" value={`${streak} days`} sub="Consecutive active days" icon={<Flame className="h-5 w-5" />} accent={streak > 0} /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard
          label="Next Session"
          value={nextSession ? `${nextSession.startTime}` : 'None'}
          sub={nextSession ? `${formatDateDMY(nextSession.date)} · ${nextSession.workoutType}` : 'Book a session'}
          icon={<Calendar className="h-5 w-5" />}
        /></DashboardStaggerItem>
        <DashboardStaggerItem><KpiCard
          label="Membership Expiry"
          value={daysToExpiry > 0 ? `${daysToExpiry}d left` : 'Expired'}
          sub={formatDateDMY(member.expiryDate)}
          icon={<CreditCard className="h-5 w-5" />}
          accent={daysToExpiry <= 15}
        /></DashboardStaggerItem>
      </DashboardStagger>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Today's Workout */}
        <SectionCard
          title="Today's Workout"
          subtitle={activeWorkout ? `${activeWorkout.title} · Assigned by ${trainer?.name ?? 'Coach'}` : 'No workout plan assigned yet'}
          className="xl:col-span-7"
          action={<Link to="/member/workouts" className="text-[13px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1">Open Workouts <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {!activeWorkout ? (
            <div className="py-10 text-center text-[#8E8E93]">Your trainer has not assigned an active workout plan yet. Browse the Exercise Library in My Workouts!</div>
          ) : (
            <div className="space-y-2.5">
              {activeWorkout.exercises.map((ex, i) => (
                <div key={i} className="gms-well rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white text-[14.5px]">{ex.name}</div>
                    <div className="text-[12px] text-[#8E8E93]">Rest: {ex.restSec ?? 60}s</div>
                  </div>
                  <div className="text-[13.5px] font-semibold text-emerald-300 tabular-nums">
                    {ex.sets} × {ex.reps}{ex.weight ? ` · ${ex.weight}` : ''}
                  </div>
                </div>
              ))}
              <div className="pt-2 flex justify-between items-center text-[13px] text-[#A0A0A0]">
                <span>Schedule: {activeWorkout.schedule}</span>
                <Link to="/member/workouts" className={`${btnPrimaryCls} h-9 px-4 text-[13px]`}><Play className="h-3.5 w-3.5" /> Start Guided Session</Link>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Progress Snapshot */}
        <SectionCard
          title="Weight Trend"
          subtitle="Calculated from recorded check-ins"
          className="xl:col-span-5"
          action={<Link to="/member/progress" className="text-[13px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1">Full Progress <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {weightData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-[#8E8E93]">Log measurements in My Progress to see your trend.</div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#8E8E93" fontSize={12} />
                  <YAxis domain={['auto', 'auto']} stroke="#8E8E93" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP} />
                  <Line type="monotone" dataKey="weight" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Upcoming Schedule + Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard title="Upcoming Schedule" className="xl:col-span-6" action={<Link to="/member/schedule" className="text-[13px] text-[#E32636] hover:text-white">Full Calendar →</Link>}>
          {upcomingSessions.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">No upcoming sessions booked.</div>
          ) : (
            <div className="space-y-2.5">
              {upcomingSessions.slice(0, 3).map((s) => (
                <div key={s.id} className="gms-well rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">{s.workoutType}</div>
                    <div className="text-[12.5px] text-[#8E8E93]">{formatDateDMY(s.date)} · {s.startTime}–{s.endTime} · {activeReplacement?.trainer.name ?? trainer?.name ?? 'Coach'}</div>
                  </div>
                  <StatusBadge label={s.status} tone="amber" />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Recent Notifications" className="xl:col-span-6" action={<Link to="/member/account?tab=notifications" className="text-[13px] text-[#E32636] hover:text-white">View All →</Link>}>
          {myNotifications.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">You&apos;re all caught up!</div>
          ) : (
            <div className="space-y-2.5">
              {myNotifications.slice(0, 3).map((n) => (
                <div key={n.id} className="gms-well rounded-xl p-3.5">
                  <div className="font-semibold text-white text-[14px]">{n.title}</div>
                  <div className="text-[12.5px] text-[#A0A0A0] mt-0.5">{n.body}</div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
