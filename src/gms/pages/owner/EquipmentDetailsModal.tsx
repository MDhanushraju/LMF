import { useState } from 'react';
import {
  Wrench,
  ShoppingBag,
  ShieldCheck,
  Info,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Dumbbell,
} from 'lucide-react';
import type { EquipmentMaintenanceEntry, EquipmentPurchaseEntry, EquipmentRecord } from '../../types';
import { computeEquipmentMetrics, statusTone } from '../../equipmentUtils';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { useGms } from '../../GmsContext';
import {
  Field,
  Modal,
  SegmentedControl,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../../components/UiPrimitives';

interface EquipmentDetailsModalProps {
  equipment: EquipmentRecord | null;
  onClose: () => void;
  onEdit: (eq: EquipmentRecord) => void;
}

type DetailTab = 'overview' | 'maintenance' | 'purchases' | 'warranty';

export function EquipmentDetailsModal({
  equipment,
  onClose,
  onEdit,
}: EquipmentDetailsModalProps) {
  const { db, addEquipmentMaintenance, updateEquipmentMaintenance, addEquipmentPurchase } = useGms();
  const [tab, setTab] = useState<DetailTab>('overview');
  const [showMaintForm, setShowMaintForm] = useState(false);
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);

  const [maintForm, setMaintForm] = useState({
    date: todayIso(),
    issue: '',
    actionTaken: '',
    cost: '0',
    technician: 'Jerai Service Desk',
    unitsAffected: '1',
    status: 'Open' as EquipmentMaintenanceEntry['status'],
  });

  const [purchForm, setPurchForm] = useState({
    date: todayIso(),
    quantity: '1',
    unitCost: '0',
    vendor: '',
    invoiceNo: '',
    notes: '',
  });

  if (!equipment) return null;

  const freshEq = db.equipment.find((e) => e.id === equipment.id) ?? equipment;
  const allMaint = db.equipmentMaintenanceHistory ?? [];
  const allPurch = db.equipmentPurchaseHistory ?? [];
  const itemMaint: EquipmentMaintenanceEntry[] = allMaint
    .filter((m) => m.equipmentId === freshEq.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const itemPurch: EquipmentPurchaseEntry[] = allPurch
    .filter((p) => p.equipmentId === freshEq.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const metrics = computeEquipmentMetrics(freshEq, allMaint, allPurch);
  const branchName = db.branches.find((b) => b.id === freshEq.branchId)?.name ?? freshEq.branchId;

  const handleAddMaint = (e: React.FormEvent) => {
    e.preventDefault();
    addEquipmentMaintenance({
      equipmentId: freshEq.id,
      equipmentName: freshEq.name,
      branchId: freshEq.branchId,
      date: maintForm.date,
      issue: maintForm.issue.trim(),
      actionTaken: maintForm.actionTaken.trim() || 'Pending technician action',
      cost: Math.max(0, Number(maintForm.cost) || 0),
      technician: maintForm.technician.trim() || 'Service Team',
      unitsAffected: Math.max(1, Math.min(metrics.quantity, Number(maintForm.unitsAffected) || 1)),
      status: maintForm.status,
      resolutionDate: maintForm.status === 'Resolved' ? maintForm.date : undefined,
    });
    setShowMaintForm(false);
    setMaintForm({
      date: todayIso(),
      issue: '',
      actionTaken: '',
      cost: '0',
      technician: 'Jerai Service Desk',
      unitsAffected: '1',
      status: 'Open',
    });
  };

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Number(purchForm.quantity) || 1);
    const unitCost = Math.max(0, Number(purchForm.unitCost) || 0);
    addEquipmentPurchase({
      equipmentId: freshEq.id,
      date: purchForm.date,
      quantity: qty,
      unitCost,
      vendor: purchForm.vendor.trim() || freshEq.brand || 'Authorized Supplier',
      invoiceNo: purchForm.invoiceNo.trim() || undefined,
      notes: purchForm.notes.trim() || 'Restock purchase',
    });
    setShowPurchaseForm(false);
    setPurchForm({
      date: todayIso(),
      quantity: '1',
      unitCost: String(freshEq.purchaseCost ?? 0),
      vendor: '',
      invoiceNo: '',
      notes: '',
    });
  };

  return (
    <Modal
      open={Boolean(equipment)}
      title={freshEq.name}
      subtitle={`${freshEq.id} · ${freshEq.brand ?? 'Commercial'} · ${branchName}`}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        {/* Hero strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[#121214] border border-white/[0.08]">
          <div className="flex items-center gap-4 min-w-0">
            {freshEq.imageUrl ? (
              <img
                src={freshEq.imageUrl}
                alt={freshEq.name}
                className="h-16 w-16 rounded-xl object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-xl bg-[#E32636]/12 border border-[#E32636]/25 flex items-center justify-center text-[#E32636] shrink-0">
                <Dumbbell className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={metrics.status} tone={statusTone(metrics.status)} />
                {metrics.isRepeatBreakdown && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/14 border border-amber-500/30 text-[12px] font-semibold text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Repeat Breakdown ({metrics.maintenanceCount}×)
                  </span>
                )}
              </div>
              <div className="text-[13.5px] text-[#A0A0A0] truncate">
                {freshEq.category}
                {freshEq.weightOrCapacity ? ` · ${freshEq.weightOrCapacity}` : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(freshEq);
            }}
            className={btnSecondaryCls}
          >
            Edit Equipment
          </button>
        </div>

        {/* 4 Financial & Lifecycle Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="gms-well rounded-xl p-4">
            <div className="text-[12px] font-medium text-[#8E8E93]">Purchase Investment</div>
            <div className="mt-1.5 text-[20px] sm:text-[22px] font-bold text-white tabular-nums">
              {formatINR(metrics.totalPurchaseCost)}
            </div>
            <div className="mt-1 text-[12px] text-[#8E8E93]">
              {metrics.quantity} × {formatINR(metrics.purchaseCost)}
            </div>
          </div>

          <div className="gms-well rounded-xl p-4">
            <div className="text-[12px] font-medium text-[#8E8E93]">Maintenance Spend</div>
            <div className="mt-1.5 text-[20px] sm:text-[22px] font-bold text-[#ff6b78] tabular-nums">
              {formatINR(metrics.totalMaintenanceCost)}
            </div>
            <div className="mt-1 text-[12px] text-[#8E8E93]">
              {metrics.maintenanceCount} service {metrics.maintenanceCount === 1 ? 'log' : 'logs'}
            </div>
          </div>

          <div className="gms-well rounded-xl p-4 border-[#E32636]/25">
            <div className="text-[12px] font-medium text-[#E4E4E7]">Total Lifetime Cost</div>
            <div className="mt-1.5 text-[20px] sm:text-[22px] font-bold text-white tabular-nums">
              {formatINR(metrics.lifetimeCost)}
            </div>
            <div className="mt-1 text-[12px] text-[#8E8E93]">Purchase + repairs</div>
          </div>

          <div className="gms-well rounded-xl p-4">
            <div className="text-[12px] font-medium text-[#8E8E93]">Availability</div>
            <div className="mt-1.5 text-[20px] sm:text-[22px] font-bold text-emerald-400 tabular-nums">
              {metrics.availableQuantity} / {metrics.quantity}
            </div>
            <div className="mt-1 text-[12px] text-[#8E8E93]">
              {metrics.underMaintenance} under maintenance
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <SegmentedControl<DetailTab>
          layoutId="eq-detail-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Overview', value: 'overview', icon: <Info className="h-4 w-4" /> },
            {
              label: `Maintenance (${itemMaint.length})`,
              value: 'maintenance',
              icon: <Wrench className="h-4 w-4" />,
            },
            {
              label: `Purchases (${itemPurch.length})`,
              value: 'purchases',
              icon: <ShoppingBag className="h-4 w-4" />,
            },
            { label: 'Warranty', value: 'warranty', icon: <ShieldCheck className="h-4 w-4" /> },
          ]}
        />

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                ['Equipment ID', freshEq.id],
                ['Brand / Manufacturer', freshEq.brand ?? '—'],
                ['Category', freshEq.category],
                ['Branch', branchName],
                ['Weight / Capacity', freshEq.weightOrCapacity || 'Not specified'],
                ['Condition', freshEq.condition],
                ['Last Service', formatDateDMY(freshEq.lastMaintenance)],
                ['Next Service Due', formatDateDMY(freshEq.nextMaintenance)],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="p-3.5 rounded-xl bg-[#121214] border border-white/[0.06] flex items-center justify-between gap-3"
                >
                  <span className="text-[13px] text-[#8E8E93]">{k}</span>
                  <span className="text-[14px] font-medium text-white text-right">{v}</span>
                </div>
              ))}
            </div>
            {freshEq.description && (
              <div className="p-4 rounded-xl bg-[#121214] border border-white/[0.06]">
                <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93] mb-1.5">
                  Description
                </div>
                <p className="text-[14.5px] text-[#D4D4D8] leading-relaxed">{freshEq.description}</p>
              </div>
            )}
          </div>
        )}

        {/* MAINTENANCE HISTORY TAB */}
        {tab === 'maintenance' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13.5px] text-[#A0A0A0]">
                Open logs automatically deduct units from Available Quantity and recalculate status.
              </p>
              <button
                type="button"
                onClick={() => setShowMaintForm((v) => !v)}
                className={btnPrimaryCls}
              >
                <Plus className="h-4 w-4" /> Log Service
              </button>
            </div>

            {showMaintForm && (
              <form
                onSubmit={handleAddMaint}
                className="p-4 rounded-xl bg-[#121214] border border-[#E32636]/30 space-y-4"
              >
                <div className="grid sm:grid-cols-3 gap-3.5">
                  <Field label="Service Date">
                    <input
                      type="date"
                      required
                      className={inputCls}
                      value={maintForm.date}
                      onChange={(e) => setMaintForm({ ...maintForm, date: e.target.value })}
                    />
                  </Field>
                  <Field label="Repair Cost (₹)">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={maintForm.cost}
                      onChange={(e) => setMaintForm({ ...maintForm, cost: e.target.value })}
                    />
                  </Field>
                  <Field label="Units Affected">
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, metrics.quantity)}
                      className={inputCls}
                      value={maintForm.unitsAffected}
                      onChange={(e) => setMaintForm({ ...maintForm, unitsAffected: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Field label="Technician / Vendor">
                    <input
                      required
                      className={inputCls}
                      value={maintForm.technician}
                      onChange={(e) => setMaintForm({ ...maintForm, technician: e.target.value })}
                    />
                  </Field>
                  <Field label="Status">
                    <select
                      className={selectCls}
                      value={maintForm.status}
                      onChange={(e) =>
                        setMaintForm({
                          ...maintForm,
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
                    placeholder="e.g., Cable fraying, belt slipping..."
                    className={inputCls}
                    value={maintForm.issue}
                    onChange={(e) => setMaintForm({ ...maintForm, issue: e.target.value })}
                  />
                </Field>
                <Field label="Action Taken / Plan">
                  <input
                    placeholder="e.g., Replaced pulley bearing & lubricated track"
                    className={inputCls}
                    value={maintForm.actionTaken}
                    onChange={(e) => setMaintForm({ ...maintForm, actionTaken: e.target.value })}
                  />
                </Field>
                <div className="flex justify-end gap-2.5">
                  <button type="button" onClick={() => setShowMaintForm(false)} className={btnSecondaryCls}>
                    Cancel
                  </button>
                  <button type="submit" className={btnPrimaryCls}>Save Service Log</button>
                </div>
              </form>
            )}

            {itemMaint.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#121214] border border-white/[0.06] text-center text-[#8E8E93] text-[14.5px]">
                No maintenance records logged yet for this equipment.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] overflow-hidden bg-[#121214]">
                {itemMaint.map((m) => (
                  <div key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white text-[14.5px]">{m.issue}</span>
                        <StatusBadge
                          label={m.status}
                          tone={m.status === 'Resolved' ? 'green' : m.status === 'In Progress' ? 'blue' : 'amber'}
                        />
                      </div>
                      <p className="text-[13.5px] text-[#A0A0A0]">{m.actionTaken}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#8E8E93]">
                        <span>{formatDateDMY(m.date)}</span>
                        <span>• {m.technician}</span>
                        <span>• {m.unitsAffected} {m.unitsAffected === 1 ? 'unit' : 'units'}</span>
                        {m.resolutionDate && (
                          <span className="text-emerald-400">• Resolved {formatDateDMY(m.resolutionDate)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[15.5px] font-bold text-white tabular-nums">{formatINR(m.cost)}</div>
                        <div className="text-[11.5px] text-[#8E8E93]">Repair cost</div>
                      </div>
                      {m.status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateEquipmentMaintenance(m.id, {
                              status: 'Resolved',
                              resolutionDate: todayIso(),
                            })
                          }
                          className="h-9 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PURCHASE HISTORY TAB */}
        {tab === 'purchases' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13.5px] text-[#A0A0A0]">
                Recording a restock purchase automatically increases total equipment quantity.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPurchForm((f) => ({ ...f, unitCost: String(freshEq.purchaseCost ?? 0) }));
                  setShowPurchaseForm((v) => !v);
                }}
                className={btnPrimaryCls}
              >
                <Plus className="h-4 w-4" /> Record Purchase
              </button>
            </div>

            {showPurchaseForm && (
              <form
                onSubmit={handleAddPurchase}
                className="p-4 rounded-xl bg-[#121214] border border-white/[0.12] space-y-4"
              >
                <div className="grid sm:grid-cols-3 gap-3.5">
                  <Field label="Purchase Date">
                    <input
                      type="date"
                      required
                      className={inputCls}
                      value={purchForm.date}
                      onChange={(e) => setPurchForm({ ...purchForm, date: e.target.value })}
                    />
                  </Field>
                  <Field label="Quantity Added">
                    <input
                      type="number"
                      min={1}
                      required
                      className={inputCls}
                      value={purchForm.quantity}
                      onChange={(e) => setPurchForm({ ...purchForm, quantity: e.target.value })}
                    />
                  </Field>
                  <Field label="Cost / Unit (₹)">
                    <input
                      type="number"
                      min={0}
                      required
                      className={inputCls}
                      value={purchForm.unitCost}
                      onChange={(e) => setPurchForm({ ...purchForm, unitCost: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Field label="Vendor / Supplier">
                    <input
                      required
                      placeholder="e.g., Jerai Fitness Bengaluru"
                      className={inputCls}
                      value={purchForm.vendor}
                      onChange={(e) => setPurchForm({ ...purchForm, vendor: e.target.value })}
                    />
                  </Field>
                  <Field label="Invoice No. (Optional)">
                    <input
                      className={inputCls}
                      value={purchForm.invoiceNo}
                      onChange={(e) => setPurchForm({ ...purchForm, invoiceNo: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-[14px] text-[#D4D4D8]">
                    Total:{' '}
                    <strong className="text-white tabular-nums">
                      {formatINR((Number(purchForm.quantity) || 0) * (Number(purchForm.unitCost) || 0))}
                    </strong>
                  </div>
                  <div className="flex gap-2.5">
                    <button type="button" onClick={() => setShowPurchaseForm(false)} className={btnSecondaryCls}>
                      Cancel
                    </button>
                    <button type="submit" className={btnPrimaryCls}>Add Purchase</button>
                  </div>
                </div>
              </form>
            )}

            {itemPurch.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#121214] border border-white/[0.06] text-center text-[#8E8E93] text-[14.5px]">
                No separate purchase entries recorded yet. Showing base investment ({formatINR(metrics.totalPurchaseCost)}).
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#121214]">
                <table className="w-full text-left text-[14px] min-w-[560px]">
                  <thead className="text-[11.5px] uppercase tracking-[0.08em] text-[#8E8E93] border-b border-white/[0.06]">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Vendor / Invoice</th>
                      <th className="py-3 px-4 text-right">Qty</th>
                      <th className="py-3 px-4 text-right">Unit Cost</th>
                      <th className="py-3 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {itemPurch.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 text-[#D4D4D8] whitespace-nowrap">{formatDateDMY(p.date)}</td>
                        <td className="py-3 px-4">
                          <div className="text-white font-medium">{p.vendor}</div>
                          <div className="text-[12px] text-[#8E8E93]">
                            {p.invoiceNo ? `Inv ${p.invoiceNo}` : 'No invoice'}
                            {p.notes ? ` · ${p.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-[#D4D4D8] tabular-nums">{p.quantity}</td>
                        <td className="py-3 px-4 text-right text-[#A0A0A0] tabular-nums">{formatINR(p.unitCost)}</td>
                        <td className="py-3 px-4 text-right text-white font-semibold tabular-nums">{formatINR(p.totalCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* WARRANTY TAB */}
        {tab === 'warranty' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#121214] border border-white/[0.06] space-y-2">
              <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
                Warranty Coverage
              </div>
              <div className="text-[17px] font-semibold text-white">
                {freshEq.warranty || 'Not specified'}
              </div>
              <div className="text-[13.5px] text-[#A0A0A0]">
                Purchased on {formatDateDMY(freshEq.purchaseDate)}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-[#121214] border border-white/[0.06] space-y-2">
              <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
                Active Issues / Notes
              </div>
              <div className="text-[15.5px] font-medium text-white">
                {freshEq.issues || 'None'}
              </div>
              <div className="text-[13.5px] text-[#A0A0A0]">
                Next scheduled inspection: {formatDateDMY(freshEq.nextMaintenance)}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
