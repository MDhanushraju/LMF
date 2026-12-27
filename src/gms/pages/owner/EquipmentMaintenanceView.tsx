import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGms } from '../../GmsContext';
import type { EquipmentMaintenanceEntry, EquipmentRecord } from '../../types';
import { computeEquipmentMetrics } from '../../equipmentUtils';
import { formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import {
  Field,
  KpiCard,
  Modal,
  SectionCard,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';

interface EquipmentMaintenanceViewProps {
  branchFilter: string;
  onInspectEquipment: (eq: EquipmentRecord) => void;
}

export function EquipmentMaintenanceView({
  branchFilter,
  onInspectEquipment,
}: EquipmentMaintenanceViewProps) {
  const { db, addEquipmentMaintenance, updateEquipmentMaintenance } = useGms();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EquipmentMaintenanceEntry['status']>('ALL');
  const [eqFilter, setEqFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const visibleEquipment = useMemo(
    () => db.equipment.filter((e) => branchFilter === 'ALL' || e.branchId === branchFilter),
    [db.equipment, branchFilter]
  );

  const [form, setForm] = useState({
    equipmentId: visibleEquipment[0]?.id ?? db.equipment[0]?.id ?? '',
    date: todayIso(),
    issue: '',
    actionTaken: '',
    cost: '0',
    technician: 'Jerai Service Desk',
    unitsAffected: '1',
    status: 'Open' as EquipmentMaintenanceEntry['status'],
  });

  const allHistory = db.equipmentMaintenanceHistory ?? [];
  const allPurchases = db.equipmentPurchaseHistory ?? [];
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const scopedHistory = useMemo(
    () => allHistory.filter((m) => branchFilter === 'ALL' || m.branchId === branchFilter),
    [allHistory, branchFilter]
  );

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedHistory
      .filter((m) => {
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (eqFilter !== 'ALL' && m.equipmentId !== eqFilter) return false;
        if (
          q &&
          !`${m.equipmentName} ${m.equipmentId} ${m.issue} ${m.technician} ${m.actionTaken}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [scopedHistory, statusFilter, eqFilter, search]);

  const machineRollup = useMemo(() => {
    return visibleEquipment
      .map((eq) => ({
        eq,
        metrics: computeEquipmentMetrics(eq, allHistory, allPurchases),
      }))
      .sort((a, b) => b.metrics.lifetimeCost - a.metrics.lifetimeCost);
  }, [visibleEquipment, allHistory, allPurchases]);

  const repeatBreakdowns = useMemo(
    () =>
      machineRollup
        .filter((x) => x.metrics.isRepeatBreakdown)
        .sort((a, b) => b.metrics.maintenanceCount - a.metrics.maintenanceCount),
    [machineRollup]
  );

  const chartData = useMemo(
    () =>
      machineRollup.slice(0, 8).map(({ eq, metrics }) => ({
        name: eq.name.length > 20 ? `${eq.name.slice(0, 18)}…` : eq.name,
        fullName: eq.name,
        Purchase: metrics.totalPurchaseCost,
        Maintenance: metrics.totalMaintenanceCost,
      })),
    [machineRollup]
  );

  const openLogs = scopedHistory.filter((m) => m.status !== 'Resolved').length;
  const totalRepairSpend = scopedHistory.reduce((s, m) => s + (m.cost || 0), 0);

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = db.equipment.find((eq) => eq.id === form.equipmentId);
    if (!target) return;
    addEquipmentMaintenance({
      equipmentId: target.id,
      equipmentName: target.name,
      branchId: target.branchId,
      date: form.date,
      issue: form.issue.trim(),
      actionTaken: form.actionTaken.trim() || 'Inspection scheduled',
      cost: Math.max(0, Number(form.cost) || 0),
      technician: form.technician.trim() || 'Service Team',
      unitsAffected: Math.max(1, Math.min(target.quantity ?? 1, Number(form.unitsAffected) || 1)),
      status: form.status,
      resolutionDate: form.status === 'Resolved' ? form.date : undefined,
    });
    setModalOpen(false);
    setForm({
      equipmentId: visibleEquipment[0]?.id ?? '',
      date: todayIso(),
      issue: '',
      actionTaken: '',
      cost: '0',
      technician: 'Jerai Service Desk',
      unitsAffected: '1',
      status: 'Open',
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Service Logs"
          value={scopedHistory.length}
          sub="Historical maintenance events"
          icon={<Wrench className="h-5 w-5" />}
        />
        <KpiCard
          label="Open / In Progress"
          value={openLogs}
          sub="Actively affecting availability"
          icon={<AlertTriangle className="h-5 w-5" />}
          accent={openLogs > 0}
        />
        <KpiCard
          label="Total Repair Spend"
          value={formatINRCompact(totalRepairSpend)}
          sub={formatINR(totalRepairSpend)}
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <KpiCard
          label="Repeat-Breakdown Machines"
          value={repeatBreakdowns.length}
          sub="2+ service logs recorded"
          icon={<AlertTriangle className="h-5 w-5" />}
          trendTone={repeatBreakdowns.length > 0 ? 'negative' : 'positive'}
          trend={repeatBreakdowns.length > 0 ? 'Review ROI' : 'Healthy'}
        />
      </div>

      {/* Repeat Breakdown Watchlist + Lifetime Cost Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          className="xl:col-span-5"
          title="Repeat Breakdown Watchlist"
          subtitle="Machines with 2 or more service logs — identify high-maintenance assets"
        >
          {repeatBreakdowns.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93] text-[14.5px]">
              No repeat-breakdown machines in the current branch scope.
            </div>
          ) : (
            <div className="space-y-3">
              {repeatBreakdowns.map(({ eq, metrics }) => {
                const pct =
                  metrics.totalPurchaseCost > 0
                    ? Math.round((metrics.totalMaintenanceCost / metrics.totalPurchaseCost) * 100)
                    : 0;
                return (
                  <div
                    key={eq.id}
                    className="p-4 rounded-xl bg-[#131315] border border-amber-500/25 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-white text-[15px] truncate">{eq.name}</div>
                        <div className="text-[12.5px] text-[#8E8E93]">
                          {eq.id} · {branchName(eq.branchId)}
                        </div>
                      </div>
                      <StatusBadge
                        label={`${metrics.maintenanceCount} breakdowns`}
                        tone={metrics.maintenanceCount >= 3 ? 'red' : 'amber'}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[12.5px]">
                      <div>
                        <div className="text-[#8E8E93]">Repair Cost</div>
                        <div className="text-[#ff6b78] font-semibold tabular-nums">
                          {formatINR(metrics.totalMaintenanceCost)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#8E8E93]">Lifetime Total</div>
                        <div className="text-white font-semibold tabular-nums">
                          {formatINR(metrics.lifetimeCost)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#8E8E93]">Repair / Price</div>
                        <div className="text-amber-300 font-semibold tabular-nums">{pct}%</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEquipment(eq)}
                      className="text-left text-[13px] font-semibold text-[#E32636] hover:text-white transition-colors cursor-pointer"
                    >
                      Inspect full machine history →
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Lifetime Cost per Machine"
          subtitle="Purchase investment vs cumulative maintenance spend (INR)"
        >
          {chartData.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-[#8E8E93]">
              No equipment records available.
            </div>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatINRCompact(Number(v))}
                    stroke="#8E8E93"
                    fontSize={12}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    stroke="#D4D4D8"
                    fontSize={12}
                  />
                  <Tooltip
                    formatter={(value: unknown) => formatINR(Number(value ?? 0))}
                    contentStyle={{
                      backgroundColor: '#161618',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '13.5px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '6px' }} />
                  <Bar dataKey="Purchase" stackId="a" fill="#52525B" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Maintenance" stackId="a" fill="#E32636" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Full Maintenance Ledger */}
      <SectionCard
        title="Equipment Maintenance Ledger"
        subtitle="Chronological log of every repair, inspection, cost, and resolution"
        padded={false}
        action={
          <button
            type="button"
            onClick={() => {
              if (!form.equipmentId && visibleEquipment[0]) {
                setForm((f) => ({ ...f, equipmentId: visibleEquipment[0].id }));
              }
              setModalOpen(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="h-4 w-4" /> Log Maintenance
          </button>
        }
      >
        <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search machine, issue, or technician..."
              className={`${inputCls} h-11 pl-10 text-[14.5px]`}
            />
          </div>
          <select
            value={eqFilter}
            onChange={(e) => setEqFilter(e.target.value)}
            className={selectCompactCls}
          >
            <option value="ALL">All Equipment</option>
            {visibleEquipment.map((eq) => (
              <option key={eq.id} value={eq.id}>{eq.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className={selectCompactCls}
          >
            <option value="ALL">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Equipment</th>
                <th className={tableThCls}>Issue &amp; Action</th>
                <th className={tableThCls}>Technician</th>
                <th className={tableThCls}>Units</th>
                <th className={`${tableThCls} text-right`}>Cost</th>
                <th className={tableThCls}>Status</th>
                <th className={`${tableThCls} text-right`}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#8E8E93] text-[14.5px]">
                    No maintenance entries match your filters.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((m) => {
                  const eqObj = db.equipment.find((e) => e.id === m.equipmentId);
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className={`${tableTdCls} whitespace-nowrap`}>
                        <div>{formatDateDMY(m.date)}</div>
                        {m.resolutionDate && (
                          <div className="text-[12px] text-emerald-400">
                            Done {formatDateDMY(m.resolutionDate)}
                          </div>
                        )}
                      </td>
                      <td className={tableTdCls}>
                        <button
                          type="button"
                          onClick={() => eqObj && onInspectEquipment(eqObj)}
                          className="text-left hover:text-[#E32636] transition-colors cursor-pointer"
                        >
                          <div className="font-semibold text-white">{m.equipmentName}</div>
                          <div className="text-[12.5px] text-[#8E8E93]">
                            {m.equipmentId} · {branchName(m.branchId)}
                          </div>
                        </button>
                      </td>
                      <td className={`${tableTdCls} max-w-[290px]`}>
                        <div className="font-medium text-white">{m.issue}</div>
                        <div className="text-[13px] text-[#A0A0A0] mt-0.5">{m.actionTaken}</div>
                      </td>
                      <td className={`${tableTdCls} text-[#D4D4D8] whitespace-nowrap`}>{m.technician}</td>
                      <td className={`${tableTdCls} tabular-nums`}>{m.unitsAffected}</td>
                      <td className={`${tableTdCls} text-right font-semibold text-white tabular-nums whitespace-nowrap`}>
                        {formatINR(m.cost)}
                      </td>
                      <td className={tableTdCls}>
                        <StatusBadge
                          label={m.status}
                          tone={m.status === 'Resolved' ? 'green' : m.status === 'In Progress' ? 'blue' : 'amber'}
                        />
                      </td>
                      <td className={`${tableTdCls} text-right`}>
                        {m.status !== 'Resolved' ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateEquipmentMaintenance(m.id, {
                                status: 'Resolved',
                                resolutionDate: todayIso(),
                              })
                            }
                            className="h-9 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                          </button>
                        ) : (
                          <span className="text-[12.5px] text-[#8E8E93]">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Log Maintenance Modal */}
      <Modal
        open={modalOpen}
        title="Log Equipment Maintenance"
        subtitle="Record a repair, inspection, or breakdown cost"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleLogSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Equipment">
              <select
                required
                className={selectCls}
                value={form.equipmentId}
                onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
              >
                {visibleEquipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} ({branchName(eq.branchId)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Service Date">
              <input
                type="date"
                required
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </Field>
            <Field label="Repair Cost (₹)">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </Field>
            <Field label="Units Affected">
              <input
                type="number"
                min={1}
                className={inputCls}
                value={form.unitsAffected}
                onChange={(e) => setForm({ ...form, unitsAffected: e.target.value })}
              />
            </Field>
            <Field label="Technician / Vendor">
              <input
                required
                className={inputCls}
                value={form.technician}
                onChange={(e) => setForm({ ...form, technician: e.target.value })}
              />
            </Field>
            <Field label="Status">
              <select
                className={selectCls}
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as EquipmentMaintenanceEntry['status'],
                  })
                }
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </Field>
          </div>
          <Field label="Issue Reported">
            <input
              required
              placeholder="Describe the breakdown or maintenance task"
              className={inputCls}
              value={form.issue}
              onChange={(e) => setForm({ ...form, issue: e.target.value })}
            />
          </Field>
          <Field label="Action Taken / Resolution Notes">
            <input
              placeholder="e.g., Ordered replacement cable, scheduled Saturday visit"
              className={inputCls}
              value={form.actionTaken}
              onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>Save Maintenance Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
