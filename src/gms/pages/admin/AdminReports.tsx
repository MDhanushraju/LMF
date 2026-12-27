import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { computeEquipmentMetrics } from '../../equipmentUtils';
import { exportCsv, formatINR, formatINRCompact, todayIso } from '../../utils';
import { PageHeader, SectionCard, btnSecondaryCls, inputCls, selectCompactCls } from '../../components/UiPrimitives';

type BranchReportKind =
  | 'revenue' | 'attendance' | 'memberships' | 'pending' | 'expenses'
  | 'trainers' | 'salaries' | 'registrations' | 'progress' | 'equipment';

const PALETTE = ['#E32636', '#10B981', '#F59E0B', '#38BDF8', '#A855F7'];
const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function AdminReports() {
  const { db } = useGms();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [report, setReport] = useState<BranchReportKind>('revenue');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'>('monthly');
  const today = todayIso();
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);

  const range = useMemo(() => {
    const now = new Date();
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (period === 'daily') return { f: today, t: today };
    if (period === 'weekly') { const s = new Date(now); s.setDate(now.getDate() - 6); return { f: fmt(s), t: today }; }
    if (period === 'monthly') return { f: `${today.slice(0, 7)}-01`, t: today };
    if (period === 'yearly') return { f: `${now.getFullYear()}-01-01`, t: today };
    return { f: from, t: to };
  }, [period, today, from, to]);

  const inR = (iso: string) => iso >= range.f && iso <= range.t;

  const { data, isPie, headers, csvRows, label, totalText } = useMemo(() => {
    const members = db.members.filter((m) => m.branchId === branchId);
    const payments = db.payments.filter((p) => p.branchId === branchId && inR(p.date) && p.type !== 'Refund');
    const expenses = db.expenses.filter((e) => e.branchId === branchId && inR(e.date) && e.approvalStatus !== 'Rejected');
    const att = db.attendance.filter((a) => a.branchId === branchId && inR(a.date));
    const trainers = db.trainers.filter((t) => t.branchId === branchId);
    const salaries = db.salaries.filter((s) => s.branchId === branchId);
    const eq = db.equipment.filter((e) => e.branchId === branchId && !e.archived);

    switch (report) {
      case 'revenue': {
        const map = new Map<string, number>();
        payments.forEach((p) => map.set(p.method, (map.get(p.method) ?? 0) + p.amount));
        const rows = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        return { data: rows, isPie: true, headers: ['Method', 'Amount (INR)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Revenue by Method', totalText: formatINR(payments.reduce((s, p) => s + p.amount, 0)) };
      }
      case 'attendance': {
        const map = new Map<string, number>();
        att.forEach((a) => map.set(a.date, (map.get(a.date) ?? 0) + 1));
        const rows = Array.from(map.entries()).sort().map(([name, value]) => ({ name: name.slice(5), value }));
        return { data: rows, isPie: false, headers: ['Date', 'Check-Ins'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Attendance Trend', totalText: `${att.length} check-ins` };
      }
      case 'memberships': {
        const map = new Map<string, number>();
        members.forEach((m) => { const n = db.plans.find((p) => p.id === m.planId)?.name ?? m.planId; map.set(n, (map.get(n) ?? 0) + 1); });
        const rows = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        return { data: rows, isPie: true, headers: ['Plan', 'Members'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Memberships by Plan', totalText: `${members.length} members` };
      }
      case 'pending': {
        const rows = members.filter((m) => m.pendingAmount > 0).map((m) => ({ name: m.fullName, value: m.pendingAmount }));
        return { data: rows, isPie: false, headers: ['Member', 'Pending (INR)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Pending Member Balances', totalText: formatINR(rows.reduce((s, r) => s + r.value, 0)) };
      }
      case 'expenses': {
        const map = new Map<string, number>();
        expenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
        const rows = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        return { data: rows, isPie: true, headers: ['Category', 'Amount (INR)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Expenses by Category', totalText: formatINR(expenses.reduce((s, e) => s + e.amount, 0)) };
      }
      case 'trainers': {
        const rows = trainers.map((t) => ({ name: t.name, value: members.filter((m) => m.assignedTrainerId === t.id).length }));
        return { data: rows, isPie: false, headers: ['Trainer', 'Assigned Members'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Trainer Assigned Load', totalText: `${trainers.length} trainers` };
      }
      case 'salaries': {
        const rows = salaries.map((s) => ({ name: s.trainerName, value: s.paidAmount }));
        return { data: rows, isPie: false, headers: ['Trainer', 'Paid Salary (INR)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Trainer Salary Disbursements', totalText: formatINR(salaries.reduce((s, x) => s + x.paidAmount, 0)) };
      }
      case 'registrations': {
        const map = new Map<string, number>();
        members.filter((m) => inR(m.registrationDate)).forEach((m) => map.set(m.registrationDate.slice(0, 7), (map.get(m.registrationDate.slice(0, 7)) ?? 0) + 1));
        const rows = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        return { data: rows, isPie: false, headers: ['Month', 'Registrations'], csvRows: rows.map((r) => [r.name, r.value]), label: 'New Registrations', totalText: `${rows.reduce((s, r) => s + r.value, 0)} joined` };
      }
      case 'progress': {
        const rows = members.map((m) => ({ name: m.fullName, value: m.weightKg }));
        return { data: rows, isPie: false, headers: ['Member', 'Current Weight (kg)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Current Member Weights (kg)', totalText: `${members.length} tracked` };
      }
      case 'equipment': {
        const rows = eq.map((e) => {
          const mt = computeEquipmentMetrics(e, db.equipmentMaintenanceHistory ?? [], db.equipmentPurchaseHistory ?? []);
          return { name: e.name, value: mt.lifetimeCost };
        });
        return { data: rows, isPie: false, headers: ['Equipment', 'Lifetime Cost (INR)'], csvRows: rows.map((r) => [r.name, r.value]), label: 'Equipment Lifetime Cost', totalText: formatINR(rows.reduce((s, r) => s + r.value, 0)) };
      }
    }
  }, [db, branchId, report, range]);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Analytics`}
        title="Branch Reports"
        subtitle="All metrics and exports are strictly scoped to your assigned branch."
        actions={
          <button
            type="button"
            onClick={() => exportCsv(`${branch?.code}-${report}-${today}.csv`, headers, csvRows)}
            className={btnSecondaryCls}
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <select value={report} onChange={(e) => setReport(e.target.value as BranchReportKind)} className={selectCompactCls}>
          <option value="revenue">Revenue</option>
          <option value="attendance">Attendance</option>
          <option value="memberships">Memberships</option>
          <option value="pending">Pending Payments</option>
          <option value="expenses">Expenses</option>
          <option value="trainers">Trainer Performance</option>
          <option value="salaries">Trainer Salaries</option>
          <option value="registrations">Registrations</option>
          <option value="progress">Member Progress</option>
          <option value="equipment">Equipment Inventory</option>
        </select>

        <select value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} className={selectCompactCls}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
          <option value="custom">Custom Range</option>
        </select>

        {period === 'custom' && (
          <>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputCls} w-auto h-11`} />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputCls} w-auto h-11`} />
          </>
        )}
      </div>

      <SectionCard title={label} subtitle={`Total: ${totalText} · Period ${range.f} to ${range.t}`}>
        {data.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center text-[#8E8E93]">No branch records found for the selected period.</div>
        ) : (
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {isPie ? (
                <PieChart>
                  <Pie data={data} dataKey="value" nameKey="name" innerRadius={65} outerRadius={110} isAnimationActive={false}>
                    {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => report === 'memberships' ? String(v) : formatINR(Number(v ?? 0))} />
                  <Legend wrapperStyle={{ fontSize: '13px' }} />
                </PieChart>
              ) : (
                <BarChart data={data}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" stroke="#8E8E93" fontSize={12} />
                  <YAxis stroke="#8E8E93" fontSize={12} tickFormatter={(v) => (['revenue', 'pending', 'expenses', 'salaries', 'equipment'].includes(report) ? formatINRCompact(Number(v)) : String(v))} />
                  <Tooltip contentStyle={TOOLTIP} formatter={(v: unknown) => (['revenue', 'pending', 'expenses', 'salaries', 'equipment'].includes(report) ? formatINR(Number(v ?? 0)) : String(v))} />
                  <Bar dataKey="value" fill="#E32636" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
