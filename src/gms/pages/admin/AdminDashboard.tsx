import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserPlus,
  Clock,
  Fingerprint,
  IndianRupee,
  Receipt,
  AlertTriangle,
  Wrench,
  Cake,
  Package,
  Target,
  ArrowUpRight,
  Bell,
} from 'lucide-react';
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
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { daysUntilBirthday, formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import { KpiCard, PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: '#161618',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '13.5px',
};
const PALETTE = ['#E32636', '#10B981', '#F59E0B', '#38BDF8', '#A855F7'];

export function AdminDashboard() {
  const { db } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();

  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);
  const today = todayIso();
  const monthPrefix = today.slice(0, 7);

  const members = useMemo(() => db.members.filter((m) => m.branchId === branchId), [db.members, branchId]);
  const payments = useMemo(() => db.payments.filter((p) => p.branchId === branchId), [db.payments, branchId]);
  const expenses = useMemo(() => db.expenses.filter((e) => e.branchId === branchId), [db.expenses, branchId]);
  const attendance = useMemo(() => db.attendance.filter((a) => a.branchId === branchId), [db.attendance, branchId]);
  const maintenance = useMemo(() => db.maintenance.filter((m) => m.branchId === branchId), [db.maintenance, branchId]);

  const activeMembers = members.filter((m) => m.status === 'Active');
  const newRegistrations = members.filter((m) => m.registrationDate.startsWith(monthPrefix));
  const todayAttendance = attendance.filter((a) => a.date === today);
  const pendingPayments = members.reduce((s, m) => s + m.pendingAmount, 0);
  const monthlyRevenue = payments
    .filter((p) => p.date.startsWith(monthPrefix) && p.type !== 'Refund')
    .reduce((s, p) => s + p.amount, 0);
  const monthlyExpenses = expenses
    .filter((e) => e.date.startsWith(monthPrefix) && e.approvalStatus !== 'Rejected')
    .reduce((s, e) => s + e.amount, 0);
  const monthlyRenewals = payments.filter(
    (p) => p.date.startsWith(monthPrefix) && p.type === 'Renewal'
  ).length;
  const monthlyAttendanceCount = attendance.filter((a) => a.date.startsWith(monthPrefix)).length;

  // Expiring within 30 days
  const expiringMembers = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    return activeMembers
      .map((m) => {
        const diff = Math.ceil((new Date(`${m.expiryDate}T00:00:00`).getTime() - now.getTime()) / 86400000);
        return { member: m, daysLeft: diff };
      })
      .filter((x) => x.daysLeft >= 0 && x.daysLeft <= 30)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [activeMembers, today]);

  // Retention alert: active members not visited in 7+ days
  const inactiveRisk = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    return activeMembers.filter((m) => {
      const days = Math.floor((now.getTime() - new Date(`${m.lastVisitDate}T00:00:00`).getTime()) / 86400000);
      return days >= 7;
    });
  }, [activeMembers, today]);

  // Upcoming birthdays within 14 days
  const upcomingBirthdays = useMemo(
    () =>
      members
        .map((m) => ({ member: m, days: daysUntilBirthday(m.dob, new Date()) }))
        .filter((x) => x.days <= 14)
        .sort((a, b) => a.days - b.days),
    [members]
  );

  // Low-stock product alerts
  const lowStockThreshold = db.settings.policy?.lowStockThreshold ?? 5;
  const lowStockProducts = db.products.filter((p) => {
    if (p.kind !== 'Product') return false;
    if (p.branchAvailability !== 'Both' && p.branchAvailability !== branchId) return false;
    const qty = p.stockQty ?? (parseInt(p.stockOrDuration, 10) || 0);
    return qty <= lowStockThreshold;
  });

  // Monthly Branch Targets (Owner-configured, read-only for Vice Admin)
  const target = (db.branchTargets ?? []).find(
    (t) => t.branchId === branchId && t.month === monthPrefix
  );

  // 1. Revenue Trend (last 6 months)
  const revenueTrend = useMemo(() => {
    const rows: { month: string; revenue: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const rev = payments
        .filter((p) => p.date.startsWith(key) && p.type !== 'Refund')
        .reduce((s, p) => s + p.amount, 0);
      rows.push({
        month: d.toLocaleString('en-IN', { month: 'short' }),
        revenue: rev,
      });
    }
    return rows;
  }, [payments]);

  // 2. Daily Attendance Trend (last 7 days)
  const attendanceTrend = useMemo(() => {
    const rows: { day: string; checkIns: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      rows.push({
        day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        checkIns: attendance.filter((a) => a.date === key).length,
      });
    }
    return rows;
  }, [attendance]);

  // 3. Membership Distribution Donut
  const planDistribution = useMemo(() => {
    const map = new Map<string, number>();
    members.forEach((m) => {
      const pName = db.plans.find((p) => p.id === m.planId)?.name ?? 'Other';
      map.set(pName, (map.get(pName) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [members, db.plans]);

  // 4. New Registrations (last 6 months)
  const registrationSeries = useMemo(() => {
    const rows: { month: string; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      rows.push({
        month: d.toLocaleString('en-IN', { month: 'short' }),
        count: members.filter((m) => m.registrationDate.startsWith(key)).length,
      });
    }
    return rows;
  }, [members]);

  // 5. Payment Collection Breakdown Donut
  const methodBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    payments
      .filter((p) => p.type !== 'Refund')
      .forEach((p) => map.set(p.method, (map.get(p.method) ?? 0) + p.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [payments]);

  const pendingMaintenance = maintenance.filter(
    (m) => m.status === 'Open' || m.status === 'Pending' || m.status === 'In Progress'
  );
  const notifications = db.notifications
    .filter((n) => (n.roleScope === 'admin' || n.roleScope === 'all') && (!n.branchId || n.branchId === branchId))
    .slice(0, 4);

  const quickActions = [
    { label: 'Add Member', to: '/admin/members', icon: UserPlus },
    { label: 'Add Payment', to: '/admin/payments', icon: IndianRupee },
    { label: 'Attendance', to: '/admin/attendance', icon: Fingerprint },
    { label: 'Add Trainer', to: '/admin/trainers', icon: UserCheck },
    { label: 'Add Expense', to: '/admin/expenses', icon: Receipt },
    { label: 'Maintenance', to: '/admin/maintenance', icon: Wrench },
  ];

  const targetRows = target
    ? [
        { label: 'New Registrations', actual: newRegistrations.length, goal: target.newRegistrations, fmt: (v: number) => String(v) },
        { label: 'Monthly Revenue', actual: monthlyRevenue, goal: target.revenue, fmt: (v: number) => formatINRCompact(v) },
        { label: 'Renewals', actual: monthlyRenewals, goal: target.renewals, fmt: (v: number) => String(v) },
        { label: 'Monthly Attendance', actual: monthlyAttendanceCount, goal: target.attendance, fmt: (v: number) => String(v) },
      ]
    : [];

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.code ?? 'BRANCH'} · ${branch?.name ?? 'Assigned Branch'}`}
        title={`Welcome back, ${user?.name?.split(' ')[0] ?? 'Admin'}`}
        subtitle={`${branch?.address ?? ''} · Assigned Branch Operations`}
      />

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.label}
              to={qa.to}
              className="gms-card-interactive rounded-xl px-4 py-3.5 flex items-center gap-2.5 text-[13.5px] font-semibold text-white hover:border-[#E32636]/45"
            >
              <span className="h-8 w-8 rounded-lg bg-[#E32636]/14 border border-[#E32636]/30 text-[#E32636] flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate">{qa.label}</span>
            </Link>
          );
        })}
      </div>

      {/* 8 Live Branch KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Members" value={members.length} sub={branch?.name} icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Active Members" value={activeMembers.length} sub="Valid memberships" icon={<UserCheck className="h-5 w-5" />} />
        <KpiCard label="New Registrations" value={newRegistrations.length} sub="This month" icon={<UserPlus className="h-5 w-5" />} />
        <KpiCard label="Expiring Soon" value={expiringMembers.length} sub="Next 30 days" icon={<Clock className="h-5 w-5" />} accent={expiringMembers.length > 0} />
        <KpiCard label="Today's Attendance" value={todayAttendance.length} sub="Branch check-ins" icon={<Fingerprint className="h-5 w-5" />} />
        <KpiCard label="Pending Payments" value={formatINRCompact(pendingPayments)} sub={formatINR(pendingPayments)} icon={<AlertTriangle className="h-5 w-5" />} accent={pendingPayments > 0} />
        <KpiCard label="Monthly Revenue" value={formatINRCompact(monthlyRevenue)} sub="Actual collections" icon={<IndianRupee className="h-5 w-5" />} />
        <KpiCard label="Monthly Expenses" value={formatINRCompact(monthlyExpenses)} sub="Approved & pending" icon={<Receipt className="h-5 w-5" />} />
      </div>

      {/* Monthly Branch Targets (Owner-defined, Read-only progress tracking) */}
      {targetRows.length > 0 && (
        <SectionCard
          title="Monthly Branch Targets"
          subtitle="Configured by Owner — live progress from Kammanahalli records"
          action={<StatusBadge label={monthPrefix} tone="blue" />}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {targetRows.map((t) => {
              const pct = t.goal > 0 ? Math.min(100, Math.round((t.actual / t.goal) * 100)) : 0;
              return (
                <div key={t.label} className="gms-well rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[#B4B4BC] inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-[#E32636]" /> {t.label}
                    </span>
                    <span className="font-semibold text-white tabular-nums">{pct}%</span>
                  </div>
                  <div className="text-[19px] font-bold text-white tabular-nums">
                    {t.fmt(t.actual)}{' '}
                    <span className="text-[13.5px] font-normal text-[#8E8E93]">/ {t.fmt(t.goal)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-emerald-400' : 'bg-[#E32636]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* Alerts Strip (Retention + Low Stock) */}
      {(inactiveRisk.length > 0 || lowStockProducts.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="gms-card rounded-2xl p-5 flex items-start gap-3.5 border-amber-500/25">
            <span className="h-10 w-10 rounded-xl bg-amber-500/14 text-amber-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-white">Membership Retention Alert</div>
              <p className="text-[13.5px] text-[#A0A0A0] mt-1">
                {inactiveRisk.length} active {inactiveRisk.length === 1 ? 'member has' : 'members have'} not visited in 7+ days.
                {inactiveRisk.length > 0 && ` Follow up with ${inactiveRisk.map((m) => m.fullName).slice(0, 2).join(', ')}.`}
              </p>
            </div>
          </div>
          <div className="gms-card rounded-2xl p-5 flex items-start gap-3.5 border-[#E32636]/25">
            <span className="h-10 w-10 rounded-xl bg-[#E32636]/14 text-[#E32636] flex items-center justify-center shrink-0">
              <Package className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-white">Low-Stock Alert</div>
              <p className="text-[13.5px] text-[#A0A0A0] mt-1">
                {lowStockProducts.length === 0
                  ? 'All products above threshold.'
                  : `${lowStockProducts.map((p) => `${p.name} (${p.stockQty ?? p.stockOrDuration})`).join(', ')} at or below ${lowStockThreshold} units.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionCard title="Monthly Revenue Trend" subtitle="Actual collections over last 6 months">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueTrend}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" stroke="#8E8E93" fontSize={12.5} />
                <YAxis stroke="#8E8E93" fontSize={12} tickFormatter={(v) => formatINRCompact(Number(v))} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => formatINR(Number(v ?? 0))} />
                <Line type="monotone" dataKey="revenue" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Daily Attendance Trend" subtitle="Check-ins recorded over the past 7 days">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={attendanceTrend}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#8E8E93" fontSize={12.5} />
                <YAxis stroke="#8E8E93" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="checkIns" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4, fill: '#10B981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <SectionCard title="Membership Distribution" subtitle="By plan type">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planDistribution} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} isAnimationActive={false}>
                  {planDistribution.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12.5px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="New Registrations" subtitle="Last 6 months">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={registrationSeries}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" stroke="#8E8E93" fontSize={12} />
                <YAxis stroke="#8E8E93" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" fill="#E32636" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Payment Collection Breakdown" subtitle="By payment method">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={methodBreakdown} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} isAnimationActive={false}>
                  {methodBreakdown.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => formatINR(Number(v ?? 0))} />
                <Legend wrapperStyle={{ fontSize: '12.5px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        <SectionCard title="Recent Registrations" action={<Link to="/admin/members" className="text-[13px] text-[#E32636] hover:text-white inline-flex items-center gap-1">View <ArrowUpRight className="h-3.5 w-3.5" /></Link>}>
          <div className="space-y-3">
            {members.slice(0, 4).map((m) => (
              <Link key={m.id} to={`/admin/members/${m.id}`} className="flex items-center justify-between gap-3 p-3 rounded-xl gms-well hover:border-white/[0.15] transition-colors">
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-white truncate">{m.fullName}</div>
                  <div className="text-[12px] text-[#8E8E93]">{m.id} · {formatDateDMY(m.registrationDate)}</div>
                </div>
                <StatusBadge label={m.status} tone={m.status === 'Active' ? 'green' : 'amber'} />
              </Link>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Recent Payments" action={<Link to="/admin/payments" className="text-[13px] text-[#E32636] hover:text-white inline-flex items-center gap-1">View <ArrowUpRight className="h-3.5 w-3.5" /></Link>}>
          <div className="space-y-3">
            {payments.slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl gms-well">
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-white truncate">{p.memberName}</div>
                  <div className="text-[12px] text-[#8E8E93]">{p.method} · {formatDateDMY(p.date)}</div>
                </div>
                <div className="text-[15px] font-bold text-emerald-400 tabular-nums">{formatINR(p.amount)}</div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Upcoming Expirations" action={<Link to="/admin/memberships" className="text-[13px] text-[#E32636] hover:text-white inline-flex items-center gap-1">Manage <ArrowUpRight className="h-3.5 w-3.5" /></Link>}>
          {expiringMembers.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93] text-[14px]">No expirations in the next 30 days.</div>
          ) : (
            <div className="space-y-3">
              {expiringMembers.slice(0, 4).map(({ member, daysLeft }) => (
                <div key={member.id} className="flex items-center justify-between gap-3 p-3 rounded-xl gms-well">
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold text-white truncate">{member.fullName}</div>
                    <div className="text-[12px] text-[#8E8E93]">Expires {formatDateDMY(member.expiryDate)}</div>
                  </div>
                  <StatusBadge label={`${daysLeft}d left`} tone={daysLeft <= 10 ? 'red' : 'amber'} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Upcoming Birthdays" action={<Link to="/admin/birthdays" className="text-[13px] text-[#E32636] hover:text-white inline-flex items-center gap-1">Send <ArrowUpRight className="h-3.5 w-3.5" /></Link>}>
          {upcomingBirthdays.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93] text-[14px]">No birthdays in the next 14 days.</div>
          ) : (
            <div className="space-y-3">
              {upcomingBirthdays.map(({ member, days }) => (
                <div key={member.id} className="flex items-center justify-between gap-3 p-3 rounded-xl gms-well">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cake className="h-4.5 w-4.5 text-[#E32636] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-white truncate">{member.fullName}</div>
                      <div className="text-[12px] text-[#8E8E93]">{formatDateDMY(member.dob)}</div>
                    </div>
                  </div>
                  <StatusBadge label={days === 0 ? 'Today' : `In ${days}d`} tone={days === 0 ? 'red' : 'amber'} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Pending Maintenance" action={<Link to="/admin/maintenance" className="text-[13px] text-[#E32636] hover:text-white inline-flex items-center gap-1">View <ArrowUpRight className="h-3.5 w-3.5" /></Link>}>
          {pendingMaintenance.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93] text-[14px]">No open maintenance requests.</div>
          ) : (
            <div className="space-y-3">
              {pendingMaintenance.slice(0, 4).map((m) => (
                <div key={m.id} className="p-3 rounded-xl gms-well flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-white truncate">{m.equipmentName}</div>
                    <div className="text-[12px] text-[#A0A0A0] truncate">{m.issue}</div>
                  </div>
                  <StatusBadge label={m.priority} tone={m.priority === 'High' || m.priority === 'Urgent' ? 'red' : 'amber'} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Important Notifications">
          {notifications.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93] text-[14px]">All caught up.</div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="p-3 rounded-xl gms-well flex items-start gap-2.5">
                  <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${n.read ? 'text-[#8E8E93]' : 'text-[#E32636]'}`} />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-white">{n.title}</div>
                    <div className="text-[12.5px] text-[#A0A0A0] leading-snug">{n.body}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
