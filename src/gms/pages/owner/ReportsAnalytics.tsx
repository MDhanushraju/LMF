import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, BarChart3, Inbox } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useGms } from '../../GmsContext';
import { exportCsv, formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import {
  KpiCard,
  PageHeader,
  SectionCard,
  StatusBadge,
  btnSecondaryCls,
  inputCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';

type ReportKind =
  | 'revenue'
  | 'branch'
  | 'attendance'
  | 'memberships'
  | 'pending'
  | 'expenses'
  | 'trainers'
  | 'salaries'
  | 'registrations'
  | 'progress';

type PeriodKind = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

const TOOLTIP_STYLE = {
  backgroundColor: '#141416',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '13.5px',
};

const PALETTE = ['#E32636', '#10B981', '#F59E0B', '#38BDF8', '#A855F7', '#71717A'];

function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-[260px] gms-well rounded-xl flex flex-col items-center justify-center text-center px-6">
      <Inbox className="h-8 w-8 text-[#5F5F67] mb-2" />
      <div className="text-[14px] font-medium text-white">No matching data</div>
      <p className="text-[12.5px] text-[#7F7F87] mt-1 max-w-sm">{message}</p>
    </div>
  );
}

export function ReportsAnalytics() {
  const { db } = useGms();
  const [report, setReport] = useState<ReportKind>('revenue');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [period, setPeriod] = useState<PeriodKind>('monthly');

  const todayStr = todayIso();
  const defaultMonthStart = `${todayStr.slice(0, 7)}-01`;
  const [customFrom, setCustomFrom] = useState(defaultMonthStart);
  const [customTo, setCustomTo] = useState(todayStr);
  const [selectedMemberId, setSelectedMemberId] = useState(db.members[0]?.id ?? '');

  // Date range resolved strictly from local dates
  const range = useMemo(() => {
    const now = new Date();
    if (period === 'daily') return { from: todayStr, to: todayStr };
    if (period === 'weekly') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { from: toLocalIso(start), to: todayStr };
    }
    if (period === 'monthly') return { from: defaultMonthStart, to: todayStr };
    if (period === 'yearly') return { from: `${now.getFullYear()}-01-01`, to: todayStr };
    return { from: customFrom || defaultMonthStart, to: customTo || todayStr };
  }, [period, todayStr, defaultMonthStart, customFrom, customTo]);

  const inRange = (iso: string) => iso >= range.from && iso <= range.to;
  const inBranch = (branchId: string) => branchFilter === 'ALL' || branchId === branchFilter;
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  // Filtered base collections
  const payments = useMemo(
    () => db.payments.filter((p) => inBranch(p.branchId) && inRange(p.date)),
    [db.payments, branchFilter, range]
  );
  const expenses = useMemo(
    () => db.expenses.filter((e) => inBranch(e.branchId) && inRange(e.date)),
    [db.expenses, branchFilter, range]
  );
  const attendance = useMemo(
    () => db.attendance.filter((a) => inBranch(a.branchId) && inRange(a.date)),
    [db.attendance, branchFilter, range]
  );
  const membersAll = useMemo(
    () => db.members.filter((m) => inBranch(m.branchId)),
    [db.members, branchFilter]
  );
  const membersRegistered = useMemo(
    () => membersAll.filter((m) => inRange(m.registrationDate)),
    [membersAll, range]
  );
  const trainers = useMemo(
    () => db.trainers.filter((t) => inBranch(t.branchId)),
    [db.trainers, branchFilter]
  );
  const salaries = useMemo(
    () => db.salaries.filter((s) => inBranch(s.branchId)),
    [db.salaries, branchFilter]
  );

  // Core Financial Calculations (exact net collected = inflows - refunds)
  const inflows = payments.filter((p) => p.type !== 'Refund').reduce((s, p) => s + p.amount, 0);
  const refunds = payments.filter((p) => p.type === 'Refund').reduce((s, p) => s + p.amount, 0);
  const netRevenue = Math.max(0, inflows - refunds);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const netCollection = netRevenue - totalExpenses;
  const totalPending = membersAll.reduce((s, m) => s + m.pendingAmount, 0);

  // Chart: Revenue over time (LineChart)
  const revenueByDate = useMemo(() => {
    const map: Record<string, number> = {};
    payments.forEach((p) => {
      const delta = p.type === 'Refund' ? -p.amount : p.amount;
      map[p.date] = (map[p.date] ?? 0) + delta;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date: formatDateDMY(date), revenue: Math.max(0, amount) }));
  }, [payments]);

  // Chart: Monthly Income vs Expenses (Grouped BarChart — last 6 months in branch)
  const incomeVsExpenses = useMemo(() => {
    const now = new Date();
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const pRows = db.payments.filter((p) => inBranch(p.branchId) && p.date.startsWith(key));
      const rev = Math.max(
        0,
        pRows.filter((p) => p.type !== 'Refund').reduce((s, p) => s + p.amount, 0) -
          pRows.filter((p) => p.type === 'Refund').reduce((s, p) => s + p.amount, 0)
      );
      const exp = db.expenses
        .filter((e) => inBranch(e.branchId) && e.date.startsWith(key))
        .reduce((s, e) => s + e.amount, 0);
      out.push({
        month: d.toLocaleString('en-IN', { month: 'short' }),
        income: rev,
        expenses: exp,
      });
    }
    return out;
  }, [db.payments, db.expenses, branchFilter]);

  // Chart: Payment Status (Donut)
  const paymentStatusDonut = useMemo(() => {
    const counts: Record<string, number> = { Paid: 0, Partial: 0, Pending: 0, Refunded: 0 };
    membersAll.forEach((m) => {
      counts[m.paymentStatus] = (counts[m.paymentStatus] ?? 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [membersAll]);

  // Chart: Branch Comparison (BarChart)
  const branchComparison = useMemo(
    () =>
      db.branches.map((b) => {
        const bPay = db.payments.filter((p) => p.branchId === b.id && inRange(p.date));
        const rev = Math.max(
          0,
          bPay.filter((p) => p.type !== 'Refund').reduce((s, p) => s + p.amount, 0) -
            bPay.filter((p) => p.type === 'Refund').reduce((s, p) => s + p.amount, 0)
        );
        const exp = db.expenses
          .filter((e) => e.branchId === b.id && inRange(e.date))
          .reduce((s, e) => s + e.amount, 0);
        return {
          name: b.name,
          revenue: rev,
          expenses: exp,
          net: rev - exp,
          members: db.members.filter((m) => m.branchId === b.id).length,
          attendance: db.attendance.filter((a) => a.branchId === b.id && inRange(a.date)).length,
        };
      }),
    [db, range]
  );

  // Chart: Attendance Trend (LineChart) + By Weekday (BarChart)
  const attendanceTrend = useMemo(() => {
    const map: Record<string, number> = {};
    attendance.forEach((a) => {
      map[a.date] = (map[a.date] ?? 0) + 1;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, visits]) => ({ date: formatDateDMY(date), visits }));
  }, [attendance]);

  const attendanceByWeekday = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = days.map((day) => ({ day, visits: 0 }));
    attendance.forEach((a) => {
      const idx = new Date(`${a.date}T00:00:00`).getDay();
      if (buckets[idx]) buckets[idx].visits++;
    });
    return buckets;
  }, [attendance]);

  // Chart: Membership Plan Distribution & Active vs Expired (Donuts)
  const planDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    membersAll.forEach((m) => {
      const name = db.plans.find((p) => p.id === m.planId)?.name ?? m.planId;
      map[name] = (map[name] ?? 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [membersAll, db.plans]);

  const membershipStatusDonut = useMemo(() => {
    const map: Record<string, number> = { Active: 0, Expired: 0, Inactive: 0 };
    membersAll.forEach((m) => {
      map[m.status] = (map[m.status] ?? 0) + 1;
    });
    return Object.entries(map)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [membersAll]);

  // Chart: Expense Categories (Donut)
  const expenseCategories = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  // Chart: Trainer Performance (BarChart)
  const trainerPerf = useMemo(
    () =>
      trainers.map((t) => ({
        name: t.name,
        members: db.members.filter((m) => m.assignedTrainerId === t.id).length,
        attendanceRate: t.attendanceRate,
        rating: t.rating,
      })),
    [trainers, db.members]
  );

  // Chart: Registrations over time (LineChart) + Expiries
  const registrationTrend = useMemo(() => {
    const map: Record<string, number> = {};
    membersRegistered.forEach((m) => {
      map[m.registrationDate] = (map[m.registrationDate] ?? 0) + 1;
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date: formatDateDMY(date), count }));
  }, [membersRegistered]);

  // Chart: Member Weight Progress (LineChart)
  const activeMemberForProgress =
    db.members.find((m) => m.id === selectedMemberId) ?? db.members[0];
  const progressData = useMemo(() => {
    if (!activeMemberForProgress) return [];
    return db.progressRecords
      .filter((p) => p.memberId === activeMemberForProgress.id)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((p) => ({ date: formatDateDMY(p.date), weightKg: p.weightKg }));
  }, [db.progressRecords, activeMemberForProgress]);

  // Filtered CSV Export matching active report & filters
  const handleExport = () => {
    const stamp = `${report}-${branchFilter}-${range.from}_to_${range.to}.csv`;
    if (report === 'revenue') {
      exportCsv(
        stamp,
        ['Receipt', 'Date', 'Member', 'Branch', 'Type', 'Method', 'Amount (INR)', 'Status'],
        payments.map((p) => [p.receiptNo, formatDateDMY(p.date), p.memberName, branchName(p.branchId), p.type, p.method, p.amount, p.status])
      );
    } else if (report === 'branch') {
      exportCsv(
        stamp,
        ['Branch', 'Members', 'Attendance', 'Revenue (INR)', 'Expenses (INR)', 'Net (INR)'],
        branchComparison.map((b) => [b.name, b.members, b.attendance, b.revenue, b.expenses, b.net])
      );
    } else if (report === 'attendance') {
      exportCsv(
        stamp,
        ['Member ID', 'Member', 'Branch', 'Date', 'Time', 'Device', 'Status'],
        attendance.map((a) => [a.memberId, a.memberName, branchName(a.branchId), formatDateDMY(a.date), a.checkInTime, a.device, a.verificationStatus])
      );
    } else if (report === 'pending') {
      exportCsv(
        stamp,
        ['Member ID', 'Name', 'Branch', 'Plan Fee', 'Paid', 'Pending', 'Status'],
        membersAll.filter((m) => m.pendingAmount > 0).map((m) => [m.id, m.fullName, branchName(m.branchId), m.planAmount, m.amountPaid, m.pendingAmount, m.paymentStatus])
      );
    } else if (report === 'expenses') {
      exportCsv(
        stamp,
        ['Date', 'Branch', 'Category', 'Description', 'Paid To', 'Amount (INR)'],
        expenses.map((e) => [formatDateDMY(e.date), branchName(e.branchId), e.category, e.description, e.paidTo, e.amount])
      );
    } else if (report === 'trainers') {
      exportCsv(
        stamp,
        ['Trainer', 'Assigned Members', 'Attendance Rate %', 'Rating'],
        trainerPerf.map((t) => [t.name, t.members, t.attendanceRate, t.rating])
      );
    } else if (report === 'salaries') {
      exportCsv(
        stamp,
        ['Trainer', 'Branch', 'Month', 'Monthly Salary', 'Paid', 'Pending', 'Status'],
        salaries.map((s) => [s.trainerName, branchName(s.branchId), s.month, s.monthlySalary, s.paidAmount, s.pendingAmount, s.status])
      );
    } else {
      exportCsv(
        stamp,
        ['Member ID', 'Name', 'Branch', 'Registration', 'Expiry', 'Status'],
        membersRegistered.map((m) => [m.id, m.fullName, branchName(m.branchId), formatDateDMY(m.registrationDate), formatDateDMY(m.expiryDate), m.status])
      );
    }
  };

  const pendingMembers = membersAll.filter((m) => m.pendingAmount > 0);
  const renewals = payments.filter((p) => p.type === 'Renewal');
  const expiringMembers = membersAll
    .filter((m) => m.status === 'Expired' || (m.status === 'Active' && inRange(m.expiryDate)))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Executive Intelligence"
        title="Reports & Analytics"
        subtitle={`Live calculations from stored records · ${formatDateDMY(range.from)} to ${formatDateDMY(range.to)}`}
        actions={
          <button type="button" onClick={handleExport} className={btnSecondaryCls}>
            <Download className="h-4 w-4" /> Export Filtered CSV
          </button>
        }
      />

      {/* Unified Filter Bar */}
      <div className="gms-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="Report type"
          value={report}
          onChange={(e) => setReport(e.target.value as ReportKind)}
          className={selectCompactCls}
        >
          <option value="revenue">Revenue &amp; Payments</option>
          <option value="branch">Branch Comparison</option>
          <option value="attendance">Attendance Report</option>
          <option value="memberships">Membership &amp; Plans</option>
          <option value="pending">Pending Payments</option>
          <option value="expenses">Expenses Report</option>
          <option value="trainers">Trainer Performance</option>
          <option value="salaries">Trainer Salaries</option>
          <option value="registrations">Registrations &amp; Expiries</option>
          <option value="progress">Member Fitness Progress</option>
        </select>

        <select
          aria-label="Filter report branch"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className={selectCompactCls}
        >
          <option value="ALL">All Branches</option>
          {db.branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter report period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as PeriodKind)}
          className={selectCompactCls}
        >
          <option value="daily">Daily (Today)</option>
          <option value="weekly">Weekly (7 Days)</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
          <option value="custom">Custom Range</option>
        </select>

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="From date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className={`${inputCls} w-auto h-10`}
            />
            <span className="text-xs text-[#7F7F87]">to</span>
            <input
              type="date"
              aria-label="To date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className={`${inputCls} w-auto h-10`}
            />
          </div>
        )}
      </div>

      {/* 1. REVENUE & PAYMENTS */}
      {report === 'revenue' && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Net Revenue" value={formatINRCompact(netRevenue)} sub={`Refunds: ${formatINR(refunds)}`} icon={<BarChart3 className="h-4 w-4" />} accent />
            <KpiCard label="Transactions" value={payments.length} sub="Selected date range" icon={<BarChart3 className="h-4 w-4" />} />
            <KpiCard label="Expenses" value={formatINRCompact(totalExpenses)} sub="Selected date range" icon={<BarChart3 className="h-4 w-4" />} />
            <KpiCard label="Net Collection" value={formatINRCompact(netCollection)} sub="Revenue − Expenses" icon={<BarChart3 className="h-4 w-4" />} />
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            <SectionCard className="lg:col-span-8" title="Revenue Over Time" subtitle="Line chart of net payments in selected range">
              {revenueByDate.length === 0 ? (
                <EmptyChart message="No payments recorded in this branch and date range." />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueByDate}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} padding={{ left: 16, right: 16 }} />
                      <YAxis width={68} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatINR(Number(v)), 'Revenue']} />
                      <Line type="monotone" dataKey="revenue" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            <SectionCard className="lg:col-span-4" title="Payment Status" subtitle="Proportion across current members">
              {paymentStatusDonut.length === 0 ? (
                <EmptyChart message="No member records found for this branch." />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie isAnimationActive={false} data={paymentStatusDonut} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={3} stroke="none">
                        {paymentStatusDonut.map((e, idx) => <Cell key={e.name} fill={PALETTE[idx % PALETTE.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard title="Monthly Income vs Expenses" subtitle="Grouped bar chart across last 6 months">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeVsExpenses}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                  <YAxis width={72} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10B981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#E32636" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 2. BRANCH COMPARISON */}
      {report === 'branch' && (
        <div className="space-y-5">
          <SectionCard title="Branch Revenue Comparison" subtitle="Grouped comparison for selected date range">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchComparison}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis width={76} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="revenue" name="Revenue" fill="#E32636" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#52525B" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <div className="grid md:grid-cols-2 gap-5">
            {branchComparison.map((b) => (
              <SectionCard key={b.name} title={b.name}>
                <div className="grid grid-cols-2 gap-3">
                  <div className="gms-well p-3.5 rounded-xl"><div className="text-[11px] text-[#7F7F87]">Members</div><div className="text-[20px] font-semibold text-white tabular-nums mt-0.5">{b.members}</div></div>
                  <div className="gms-well p-3.5 rounded-xl"><div className="text-[11px] text-[#7F7F87]">Check-ins</div><div className="text-[20px] font-semibold text-white tabular-nums mt-0.5">{b.attendance}</div></div>
                  <div className="gms-well p-3.5 rounded-xl"><div className="text-[11px] text-[#7F7F87]">Revenue</div><div className="text-[20px] font-semibold text-emerald-400 tabular-nums mt-0.5">{formatINR(b.revenue)}</div></div>
                  <div className="gms-well p-3.5 rounded-xl"><div className="text-[11px] text-[#7F7F87]">Net Collection</div><div className={`text-[20px] font-semibold tabular-nums mt-0.5 ${b.net >= 0 ? 'text-white' : 'text-[#ff6b78]'}`}>{formatINR(b.net)}</div></div>
                </div>
              </SectionCard>
            ))}
          </div>
        </div>
      )}

      {/* 3. ATTENDANCE */}
      {report === 'attendance' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <SectionCard title="Attendance Trend" subtitle="Line chart of check-ins over time">
            {attendanceTrend.length === 0 ? (
              <EmptyChart message="No attendance records match this branch and date range." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={attendanceTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <YAxis width={36} allowDecimals={false} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="visits" name="Check-ins" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Attendance by Weekday" subtitle="Bar chart across days of the week">
            {attendance.length === 0 ? (
              <EmptyChart message="No check-ins recorded in this period." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceByWeekday}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="day" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <YAxis width={36} allowDecimals={false} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="visits" name="Check-ins" fill="#E32636" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* 4. MEMBERSHIPS & PLANS */}
      {report === 'memberships' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <SectionCard title="Membership Plan Distribution" subtitle="Donut chart of enrolled members per plan">
            {planDistribution.length === 0 ? (
              <EmptyChart message="No members in the selected branch." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={false} data={planDistribution} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
                      {planDistribution.map((e, idx) => <Cell key={e.name} fill={PALETTE[idx % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Active vs Expired Memberships" subtitle="Donut chart of current membership status">
            {membershipStatusDonut.length === 0 ? (
              <EmptyChart message="No members in the selected branch." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={false} data={membershipStatusDonut} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
                      {membershipStatusDonut.map((e) => (
                        <Cell
                          key={e.name}
                          fill={e.name === 'Active' ? '#10B981' : e.name === 'Expired' ? '#E32636' : '#71717A'}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* 5. PENDING PAYMENTS */}
      {report === 'pending' && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <KpiCard label="Total Pending Balance" value={formatINR(totalPending)} sub="Across selected branch" icon={<BarChart3 className="h-4 w-4" />} accent />
            <KpiCard label="Members With Balance" value={pendingMembers.length} sub="Require follow-up" icon={<BarChart3 className="h-4 w-4" />} />
          </div>
          <SectionCard title="Outstanding Balance Ledger" padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[680px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Member</th>
                    <th className={tableThCls}>Branch</th>
                    <th className={tableThCls}>Plan Fee</th>
                    <th className={tableThCls}>Paid</th>
                    <th className={tableThCls}>Pending</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {pendingMembers.length === 0 ? (
                    <tr><td colSpan={6} className="py-10 text-center text-sm text-[#7F7F87]">No pending payments found.</td></tr>
                  ) : (
                    pendingMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.025]">
                        <td className={tableTdCls}>
                          <Link to={`/owner/members/${m.id}`} className="font-medium text-white hover:text-[#E32636]">{m.fullName}</Link>
                          <div className="text-[11px] font-mono text-[#7F7F87]">{m.id}</div>
                        </td>
                        <td className={tableTdCls}>{branchName(m.branchId)}</td>
                        <td className={`${tableTdCls} tabular-nums`}>{formatINR(m.planAmount)}</td>
                        <td className={`${tableTdCls} text-emerald-400 tabular-nums`}>{formatINR(m.amountPaid)}</td>
                        <td className={`${tableTdCls} text-[#ff6b78] font-semibold tabular-nums`}>{formatINR(m.pendingAmount)}</td>
                        <td className={tableTdCls}><StatusBadge label={m.paymentStatus} tone={m.paymentStatus === 'Partial' ? 'amber' : 'red'} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 6. EXPENSES */}
      {report === 'expenses' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <SectionCard className="lg:col-span-5" title="Expense Categories" subtitle="Donut chart showing cost proportions">
            {expenseCategories.length === 0 ? (
              <EmptyChart message="No expenses recorded in this period." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={false} data={expenseCategories} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={3} stroke="none">
                      {expenseCategories.map((e, idx) => <Cell key={e.name} fill={PALETTE[idx % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <SectionCard className="lg:col-span-7" title="Monthly Income vs Expenses" subtitle="Grouped bar comparison">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeVsExpenses}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                  <YAxis width={72} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10B981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#E32636" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>
      )}

      {/* 7. TRAINER PERFORMANCE */}
      {report === 'trainers' && (
        <SectionCard title="Trainer Performance" subtitle="Bar chart of assigned members and attendance rate %">
          {trainerPerf.length === 0 ? (
            <EmptyChart message="No trainers assigned to this branch." />
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trainerPerf}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis width={42} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="members" name="Assigned Members" fill="#E32636" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="attendanceRate" name="Attendance Rate %" fill="#10B981" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      )}

      {/* 8. TRAINER SALARIES */}
      {report === 'salaries' && (
        <SectionCard title="Trainer Salary Payroll" subtitle="Paid vs pending salary across trainers">
          {salaries.length === 0 ? (
            <EmptyChart message="No salary records found for this branch." />
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salaries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="trainerName" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis width={72} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} tickFormatter={(v) => formatINRCompact(Number(v))} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => formatINR(Number(v))} />
                  <Legend />
                  <Bar dataKey="paidAmount" name="Paid" fill="#10B981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="pendingAmount" name="Pending" fill="#E32636" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      )}

      {/* 9. REGISTRATIONS & EXPIRIES */}
      {report === 'registrations' && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <KpiCard label="New Registrations" value={membersRegistered.length} sub="Selected range" icon={<BarChart3 className="h-4 w-4" />} />
            <KpiCard label="Renewals" value={renewals.length} sub="Selected range" icon={<BarChart3 className="h-4 w-4" />} />
            <KpiCard label="Expired / Due" value={expiringMembers.length} sub="Requires renewal" icon={<BarChart3 className="h-4 w-4" />} accent />
          </div>
          <SectionCard title="Member Registrations Over Time" subtitle="Line chart of join dates">
            {registrationTrend.length === 0 ? (
              <EmptyChart message="No member registrations in this branch and date range." />
            ) : (
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={registrationTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <YAxis width={36} allowDecimals={false} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="count" name="Registrations" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* 10. MEMBER FITNESS PROGRESS */}
      {report === 'progress' && (
        <SectionCard
          title="Member Weight & Fitness Progress"
          subtitle="Line chart derived from logged progress check-ins"
          action={
            <select
              aria-label="Select member"
              value={activeMemberForProgress?.id ?? ''}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className={selectCompactCls}
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.id})
                </option>
              ))}
            </select>
          }
        >
          {progressData.length === 0 ? (
            <EmptyChart message="No weight progress records logged for this member yet." />
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} />
                  <YAxis width={48} stroke="#9CA3AF" fontSize={13} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v} kg`, 'Weight']} />
                  <Line type="monotone" dataKey="weightKg" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
