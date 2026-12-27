import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Fingerprint,
  IndianRupee,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Bell,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useGms } from '../../GmsContext';
import { formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import {
  KpiCard,
  PageHeader,
  SectionCard,
  SegmentedControl,
  StatusBadge,
} from '../../components/UiPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: '#141416',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#FFFFFF',
  fontSize: '12.5px',
};

function monthKeyLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function OwnerDashboard() {
  const { db } = useGms();
  const [branchFilter, setBranchFilter] = useState<'ALL' | 'BR-KMN' | 'BR-HRBR'>('ALL');

  const now = useMemo(() => new Date(), []);
  const todayStr = todayIso();
  const currentMonth = todayStr.slice(0, 7);

  const in30Days = useMemo(() => {
    const d = new Date(now);
    d.setDate(d.getDate() + 30);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [now]);

  const members = useMemo(
    () => db.members.filter((m) => branchFilter === 'ALL' || m.branchId === branchFilter),
    [db.members, branchFilter]
  );

  const activeMembers = members.filter((m) => m.status === 'Active').length;
  const todaysAttendance = db.attendance.filter(
    (a) => (branchFilter === 'ALL' || a.branchId === branchFilter) && a.date === todayStr
  ).length;

  const monthlyRevenue = useMemo(() => {
    const payments = db.payments.filter(
      (p) => (branchFilter === 'ALL' || p.branchId === branchFilter) && p.date.startsWith(currentMonth)
    );
    const inflows = payments.filter((p) => p.type !== 'Refund').reduce((s, p) => s + p.amount, 0);
    const refunds = payments.filter((p) => p.type === 'Refund').reduce((s, p) => s + p.amount, 0);
    return Math.max(0, inflows - refunds);
  }, [db.payments, branchFilter, currentMonth]);

  const pendingPayments = members.reduce((s, m) => s + m.pendingAmount, 0);

  const expiringSoon = useMemo(
    () =>
      members
        .filter((m) => m.status === 'Active' && m.expiryDate >= todayStr && m.expiryDate <= in30Days)
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    [members, todayStr, in30Days]
  );

  // Revenue over time: LineChart using actual database payment records (last 6 months)
  const revenueTrend = useMemo(() => {
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKeyLocal(d);
      const rows = db.payments.filter(
        (p) => (branchFilter === 'ALL' || p.branchId === branchFilter) && p.date.startsWith(key)
      );
      const inflows = rows.filter((p) => p.type !== 'Refund').reduce((s, p) => s + p.amount, 0);
      const refunds = rows.filter((p) => p.type === 'Refund').reduce((s, p) => s + p.amount, 0);
      out.push({
        month: d.toLocaleString('en-IN', { month: 'short' }),
        revenue: Math.max(0, inflows - refunds),
      });
    }
    return out;
  }, [db.payments, branchFilter, now]);

  const hasAnyRevenue = revenueTrend.some((d) => d.revenue > 0);

  // Important alerts derived honestly from real DB records
  const alerts = useMemo(() => {
    const list: { id: string; title: string; detail: string; to: string; tone: 'red' | 'amber' | 'blue' }[] = [];
    members
      .filter((m) => m.pendingAmount > 0)
      .slice(0, 3)
      .forEach((m) =>
        list.push({
          id: `due-${m.id}`,
          title: `Pending balance · ${m.fullName}`,
          detail: `${formatINR(m.pendingAmount)} due (${m.id})`,
          to: `/owner/members/${m.id}`,
          tone: 'amber',
        })
      );
    db.maintenance
      .filter((mt) => (branchFilter === 'ALL' || mt.branchId === branchFilter) && mt.status !== 'Resolved')
      .slice(0, 3)
      .forEach((mt) =>
        list.push({
          id: `mnt-${mt.id}`,
          title: `${mt.priority} maintenance · ${mt.equipmentName}`,
          detail: mt.issue,
          to: '/owner/maintenance',
          tone: mt.priority === 'Urgent' || mt.priority === 'High' ? 'red' : 'blue',
        })
      );
    return list;
  }, [members, db.maintenance, branchFilter]);

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Executive Overview"
        title="Dashboard"
        subtitle={
          branchFilter === 'ALL'
            ? 'Focused business snapshot across Kammanahalli & HRBR Layout.'
            : `Focused business snapshot for ${branchName(branchFilter)}.`
        }
        actions={
          <SegmentedControl
            ariaLabel="Filter by branch"
            layoutId="dash-branch-seg"
            value={branchFilter}
            onChange={setBranchFilter}
            options={[
              { label: 'All Branches', value: 'ALL' },
              { label: 'Kammanahalli', value: 'BR-KMN' },
              { label: 'HRBR Layout', value: 'BR-HRBR' },
            ]}
          />
        }
      />

      {/* Focused 6 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard
          label="Total Members"
          value={members.length}
          sub={members.length === 1 ? '1 registered profile' : `${members.length} registered profiles`}
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Active Memberships"
          value={activeMembers}
          sub={
            members.length > 0
              ? `${Math.round((activeMembers / members.length) * 100)}% of base`
              : 'No members in branch'
          }
          icon={<UserCheck className="h-4 w-4" />}
        />
        <KpiCard
          label="Today's Attendance"
          value={todaysAttendance}
          sub={formatDateDMY(todayStr)}
          icon={<Fingerprint className="h-4 w-4" />}
        />
        <KpiCard
          label="Monthly Revenue"
          value={formatINRCompact(monthlyRevenue)}
          sub={formatINR(monthlyRevenue)}
          accent
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <KpiCard
          label="Pending Payments"
          value={formatINRCompact(pendingPayments)}
          sub="Outstanding balance"
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label="Expiring Soon"
          value={expiringSoon.length}
          sub="Within next 30 days"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Main Row: Revenue Trend (Line Chart) + Branch Performance */}
      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-8"
          title="Revenue Trend"
          subtitle="Net collected revenue over the last 6 months (INR)"
          action={
            <Link
              to="/owner/reports"
              className="text-[12.5px] font-medium text-[#E32636] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              Full Reports <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {hasAnyRevenue ? (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueTrend} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.055)" />
                  <XAxis dataKey="month" stroke="#8E8E93" fontSize={13} tickLine={false} axisLine={false} />
                  <YAxis
                    width={72}
                    stroke="#8E8E93"
                    fontSize={12.5}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatINR(Number(v)), 'Revenue']} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#E32636"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#E32636', strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[270px] gms-well rounded-xl flex flex-col items-center justify-center text-center px-6">
              <IndianRupee className="h-8 w-8 text-[#5F5F67] mb-2" />
              <div className="text-[14px] font-medium text-white">No revenue recorded</div>
              <p className="text-[12.5px] text-[#7F7F87] mt-1">
                Payments recorded for this branch will appear automatically.
              </p>
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-4"
          title="Branch Performance"
          subtitle="Monthly snapshot"
          action={
            <Link to="/owner/branches" className="text-[12.5px] font-medium text-[#E32636] hover:underline">
              Manage
            </Link>
          }
        >
          <div className="space-y-3.5">
            {db.branches.map((b) => {
              const bMembers = db.members.filter((m) => m.branchId === b.id).length;
              const bActive = db.members.filter((m) => m.branchId === b.id && m.status === 'Active').length;
              const bRev = db.payments
                .filter((p) => p.branchId === b.id && p.date.startsWith(currentMonth) && p.type !== 'Refund')
                .reduce((s, p) => s + p.amount, 0);
              const bToday = db.attendance.filter((a) => a.branchId === b.id && a.date === todayStr).length;
              const pct = bMembers > 0 ? Math.round((bActive / bMembers) * 100) : 0;

              return (
                <div key={b.id} className="gms-well rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building2 className="h-4 w-4 text-[#E32636] shrink-0" />
                      <span className="text-[14.5px] font-semibold text-white truncate">{b.name}</span>
                    </div>
                    <StatusBadge label={b.status} tone={b.status === 'Active' ? 'green' : 'grey'} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[13px]">
                    <div>
                      <div className="text-[#8E8E93]">Members</div>
                      <div className="text-[17px] font-bold text-white tabular-nums">{bMembers}</div>
                    </div>
                    <div>
                      <div className="text-[#8E8E93]">Revenue</div>
                      <div className="text-[17px] font-bold text-emerald-400 tabular-nums">{formatINRCompact(bRev)}</div>
                    </div>
                    <div>
                      <div className="text-[#8E8E93]">Today</div>
                      <div className="text-[17px] font-bold text-white tabular-nums">{bToday}</div>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full rounded-full bg-[#E32636]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Bottom Row: Expiring Soon + Important Alerts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <SectionCard
          title="Memberships Expiring Soon"
          subtitle="Next 30 days"
          action={
            <Link to="/owner/members" className="text-[12.5px] font-medium text-[#E32636] hover:underline inline-flex items-center gap-0.5">
              View Members <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
          padded={false}
        >
          {expiringSoon.length === 0 ? (
            <div className="px-6 py-8 text-center text-[13.5px] text-[#7F7F87]">
              No memberships expiring in the next 30 days.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {expiringSoon.slice(0, 6).map((m) => (
                <Link
                  key={m.id}
                  to={`/owner/members/${m.id}`}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white truncate">{m.fullName}</div>
                    <div className="text-[12px] text-[#7F7F87]">{m.id} · {branchName(m.branchId)}</div>
                  </div>
                  <StatusBadge label={`Exp ${formatDateDMY(m.expiryDate)}`} tone="amber" />
                </Link>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Important Alerts"
          subtitle="Actionable items requiring attention"
          padded={false}
        >
          {alerts.length === 0 ? (
            <div className="px-6 py-8 text-center text-[13.5px] text-[#7F7F87]">
              All caught up — no active alerts.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {alerts.map((a) => (
                <Link
                  key={a.id}
                  to={a.to}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[#E32636] shrink-0">
                      <Bell className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-white truncate">{a.title}</div>
                      <div className="text-[12px] text-[#7F7F87] truncate">{a.detail}</div>
                    </div>
                  </div>
                  <StatusBadge label={a.tone === 'red' ? 'Urgent' : a.tone === 'amber' ? 'Due' : 'Open'} tone={a.tone} />
                </Link>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
