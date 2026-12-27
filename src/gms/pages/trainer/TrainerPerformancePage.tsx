import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  MessageSquareQuote,
  FileText,
  Users,
  CheckCircle2,
  Dumbbell,
  ClipboardList,
  UsersRound,
  Star,
  Download,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import {
  KpiCard,
  PageHeader,
  SectionCard,
  SegmentedControl,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';
import { TrainerWorkload } from './TrainerWorkload';
import { TrainerFeedback } from './TrainerFeedback';

type PerfTab = 'my' | 'members' | 'feedback' | 'reports';
type TrendRange = 'weekly' | 'monthly' | 'yearly';
type ReportType = 'progress' | 'sessions' | 'attendance' | 'assessments' | 'workouts';

const VALID_TABS: PerfTab[] = ['my', 'members', 'feedback', 'reports'];
const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function TrainerPerformancePage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as PerfTab | null;
  const tab: PerfTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'my';

  const { db } = useGms();
  const { trainerId, trainer, myMembers, myMemberIds } = useTrainerScope();

  const [range, setRange] = useState<TrendRange>('monthly');
  const [selectedMemberId, setSelectedMemberId] = useState(myMembers[0]?.id ?? '');
  const [reportType, setReportType] = useState<ReportType>('sessions');
  const [reportMember, setReportMember] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const setTab = (next: PerfTab) => {
    setParams(next === 'my' ? {} : { tab: next }, { replace: true });
  };

  const mySessions = useMemo(
    () => (db.trainingSessions ?? []).filter((s) => s.trainerId === trainerId),
    [db.trainingSessions, trainerId]
  );
  const completed = mySessions.filter((s) => s.status === 'Completed').length;
  const cancelled = mySessions.filter((s) => s.status === 'Cancelled').length;
  const groups = (db.groupSessions ?? []).filter((g) => g.trainerId === trainerId).length;
  const plans = db.workoutPlans.filter((w) => w.trainerId === trainerId && !w.isTemplate);
  const assessments = (db.fitnessAssessments ?? []).filter((a) => a.trainerId === trainerId);
  const reports = (db.progressReports ?? []).filter((r) => r.trainerId === trainerId);

  // Real DB-derived session trend grouped by range
  const trendData = useMemo(() => {
    const map = new Map<string, { label: string; Completed: number; Cancelled: number }>();
    mySessions.forEach((s) => {
      const key =
        range === 'yearly'
          ? s.date.slice(0, 4)
          : range === 'monthly'
          ? s.date.slice(0, 7)
          : s.date;
      const entry = map.get(key) ?? { label: range === 'weekly' ? formatDateDMY(key).slice(0, 5) : key, Completed: 0, Cancelled: 0 };
      if (s.status === 'Completed') entry.Completed += 1;
      if (s.status === 'Cancelled' || s.status === 'Missed') entry.Cancelled += 1;
      map.set(key, entry);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v);
  }, [mySessions, range]);

  // Member Performance (Tab B)
  const memberObj = myMembers.find((m) => m.id === selectedMemberId) ?? myMembers[0];
  const memberWeight = useMemo(
    () =>
      db.progressRecords
        .filter((p) => p.memberId === memberObj?.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), weight: p.weightKg })),
    [db.progressRecords, memberObj?.id]
  );
  const memberPRs = useMemo(
    () => (db.exercisePerformance ?? []).filter((p) => p.memberId === memberObj?.id).sort((a, b) => b.date.localeCompare(a.date)),
    [db.exercisePerformance, memberObj?.id]
  );
  const memberAsm = useMemo(
    () => (db.fitnessAssessments ?? []).filter((a) => a.memberId === memberObj?.id).sort((a, b) => b.date.localeCompare(a.date)),
    [db.fitnessAssessments, memberObj?.id]
  );
  const memberVisits = useMemo(
    () => db.attendance.filter((a) => a.memberId === memberObj?.id).length,
    [db.attendance, memberObj?.id]
  );

  // Reports (Tab D) — strictly from real DB records
  const reportRows = useMemo(() => {
    const inDate = (d: string) => (!fromDate || d >= fromDate) && (!toDate || d <= toDate);
    const inMem = (id: string) => (reportMember === 'ALL' ? myMemberIds.has(id) : id === reportMember);

    if (reportType === 'sessions') {
      return mySessions
        .filter((s) => inDate(s.date) && inMem(s.memberId))
        .map((s) => ({
          c1: formatDateDMY(s.date),
          c2: myMembers.find((m) => m.id === s.memberId)?.fullName ?? s.memberId,
          c3: s.workoutType,
          c4: `${s.durationMin} min`,
          c5: s.status,
        }));
    }
    if (reportType === 'progress') {
      return db.progressRecords
        .filter((p) => inDate(p.date) && inMem(p.memberId))
        .map((p) => ({
          c1: formatDateDMY(p.date),
          c2: myMembers.find((m) => m.id === p.memberId)?.fullName ?? p.memberId,
          c3: `${p.weightKg} kg`,
          c4: p.note || 'Weight check-in',
          c5: 'Recorded',
        }));
    }
    if (reportType === 'attendance') {
      return db.attendance
        .filter((a) => inDate(a.date) && inMem(a.memberId))
        .map((a) => ({
          c1: formatDateDMY(a.date),
          c2: myMembers.find((m) => m.id === a.memberId)?.fullName ?? a.memberId,
          c3: a.checkInTime || '—',
          c4: db.branches.find((b) => b.id === a.branchId)?.name ?? a.branchId,
          c5: a.verificationStatus,
        }));
    }
    if (reportType === 'assessments') {
      return assessments
        .filter((a) => inDate(a.date) && inMem(a.memberId))
        .map((a) => ({
          c1: formatDateDMY(a.date),
          c2: myMembers.find((m) => m.id === a.memberId)?.fullName ?? a.memberId,
          c3: `${a.weightKg} kg / ${a.heightCm} cm`,
          c4: `Waist ${a.measurements.waist} cm · Chest ${a.measurements.chest} cm`,
          c5: a.experience,
        }));
    }
    return plans
      .filter((p) => inDate(p.startDate ?? '') && inMem(p.memberId))
      .map((p) => ({
        c1: p.startDate ? formatDateDMY(p.startDate) : '—',
        c2: myMembers.find((m) => m.id === p.memberId)?.fullName ?? p.memberId,
        c3: p.title,
        c4: `${p.exercises.length} exercises · v${p.version ?? 1}`,
        c5: p.status ?? 'Active',
      }));
  }, [reportType, fromDate, toDate, reportMember, mySessions, db.progressRecords, db.attendance, db.branches, assessments, plans, myMemberIds, myMembers]);

  const exportCsv = () => {
    const header = 'Date,Member,Detail,Metric,Status';
    const body = reportRows.map((r) => [r.c1, r.c2, r.c3, r.c4, r.c5].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lmf-trainer-${reportType}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Analytics & Reporting"
        title="Performance"
        subtitle="Coaching activity trends, workload balance, member progression, immutable session feedback, and exportable real-data reports."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<PerfTab>
          layoutId="trainer-performance-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'My Performance', value: 'my', icon: <BarChart3 className="h-4 w-4" /> },
            { label: 'Member Performance', value: 'members', icon: <TrendingUp className="h-4 w-4" /> },
            { label: 'Feedback', value: 'feedback', icon: <MessageSquareQuote className="h-4 w-4" /> },
            { label: 'Reports', value: 'reports', icon: <FileText className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'my' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Assigned Members" value={myMembers.length} sub={`${myMembers.filter((m) => m.status === 'Active').length} active`} icon={<Users className="h-5 w-5" />} />
            <KpiCard label="Sessions Completed" value={completed} sub={`${cancelled} cancelled`} icon={<CheckCircle2 className="h-5 w-5" />} />
            <KpiCard label="Group Sessions" value={groups} sub="Small-group classes" icon={<UsersRound className="h-5 w-5" />} />
            <KpiCard label="Trainer Rating" value={`${trainer?.rating ?? 4.8} / 5`} sub="Member feedback" icon={<Star className="h-5 w-5" />} />
            <KpiCard label="Plans Created" value={plans.length} sub="Active member splits" icon={<Dumbbell className="h-5 w-5" />} />
            <KpiCard label="Assessments Done" value={assessments.length} sub="Intake & check-ins" icon={<ClipboardList className="h-5 w-5" />} />
            <KpiCard label="Progress Reports" value={reports.length} sub="Approved reports" icon={<FileText className="h-5 w-5" />} />
            <KpiCard label="Attendance Rate" value={`${trainer?.attendanceRate ?? 96}%`} sub="Personal consistency" icon={<CheckCircle2 className="h-5 w-5" />} />
          </div>

          <SectionCard
            title="Session Trends"
            subtitle="Calculated dynamically from recorded sessions"
            action={
              <SegmentedControl<TrendRange>
                layoutId="perf-trend-range"
                value={range}
                onChange={setRange}
                options={[{ label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }, { label: 'Yearly', value: 'yearly' }]}
              />
            }
          >
            {trendData.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-[#8E8E93]">No session records yet.</div>
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} barGap={8}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="label" stroke="#8E8E93" fontSize={12} />
                    <YAxis stroke="#8E8E93" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP} />
                    <Bar dataKey="Completed" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    <Bar dataKey="Cancelled" fill="#E32636" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <TrainerWorkload embedded />
        </div>
      )}

      {tab === 'members' && memberObj && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px] text-[#A0A0A0]">Showing weight, strength PRs, assessments, and recorded visits for assigned members.</div>
            <select value={memberObj.id} onChange={(e) => setSelectedMemberId(e.target.value)} className={selectCompactCls}>
              {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Current Weight" value={`${memberObj.weightKg} kg`} sub={`Target ${memberObj.targetWeightKg} kg`} icon={<TrendingUp className="h-5 w-5" />} />
            <KpiCard label="Recorded Visits" value={memberVisits} sub={`Total: ${memberObj.totalVisits}`} icon={<CheckCircle2 className="h-5 w-5" />} />
            <KpiCard label="Assessments" value={memberAsm.length} sub="Check-ins logged" icon={<ClipboardList className="h-5 w-5" />} />
            <KpiCard label="Personal Records" value={memberPRs.filter((p) => p.isPR).length} sub={`${memberPRs.length} lifts logged`} icon={<Star className="h-5 w-5" />} />
          </div>

          <SectionCard title={`Weight Progression — ${memberObj.fullName}`}>
            {memberWeight.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-[#8E8E93]">No weight records logged yet.</div>
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={memberWeight}>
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
      )}

      {tab === 'feedback' && <TrainerFeedback embedded />}

      {tab === 'reports' && (
        <div className="space-y-5">
          <SectionCard padded={false}>
            <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select value={reportType} onChange={(e) => setReportType(e.target.value as ReportType)} className={selectCompactCls}>
                  <option value="sessions">Training Session Reports</option>
                  <option value="progress">Member Progress Reports</option>
                  <option value="attendance">Attendance Consistency Reports</option>
                  <option value="assessments">Fitness Assessment Reports</option>
                  <option value="workouts">Workout Completion Reports</option>
                </select>
                <select value={reportMember} onChange={(e) => setReportMember(e.target.value)} className={selectCompactCls}>
                  <option value="ALL">All Assigned Members</option>
                  {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
                </select>
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={`${inputCls} h-10 w-auto text-[13px]`} aria-label="From date" />
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={`${inputCls} h-10 w-auto text-[13px]`} aria-label="To date" />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={exportCsv} className={btnSecondaryCls}><Download className="h-4 w-4" /> Export CSV</button>
                <button type="button" onClick={() => window.print()} className={btnPrimaryCls}><Printer className="h-4 w-4" /> Export PDF</button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[700px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Date</th>
                    <th className={tableThCls}>Member</th>
                    <th className={tableThCls}>Detail</th>
                    <th className={tableThCls}>Metric</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {reportRows.length === 0 ? (
                    <tr><td colSpan={5} className="py-10 text-center text-[#8E8E93]">No records match the selected filters.</td></tr>
                  ) : reportRows.map((r, i) => (
                    <tr key={i} className="hover:bg-white/[0.025]">
                      <td className={`${tableTdCls} tabular-nums`}>{r.c1}</td>
                      <td className={`${tableTdCls} font-semibold text-white`}>{r.c2}</td>
                      <td className={tableTdCls}>{r.c3}</td>
                      <td className={`${tableTdCls} text-[#A0A0A0]`}>{r.c4}</td>
                      <td className={tableTdCls}><StatusBadge label={r.c5} tone={r.c5 === 'Completed' || r.c5 === 'Active' || r.c5 === 'Verified' || r.c5 === 'Recorded' ? 'green' : 'amber'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}
