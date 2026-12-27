import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Edit3, Users, UserCheck, IndianRupee, Fingerprint, Receipt, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { BranchRecord } from '../../types';
import { formatINRCompact, todayIso } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function BranchManagement() {
  const { db, addBranch, updateBranch } = useGms();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BranchRecord | null>(null);
  const [viewing, setViewing] = useState<BranchRecord | null>(null);

  const [form, setForm] = useState({
    code: '',
    name: '',
    address: '',
    contactNumber: '+91 ',
    adminName: '',
    adminEmail: '',
    adminPhone: '+91 ',
    status: 'Active' as 'Active' | 'Inactive',
    deviceId: '',
    deviceName: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      code: `BR-0${db.branches.length + 1}`,
      name: '',
      address: '',
      contactNumber: '+91 98867 ',
      adminName: '',
      adminEmail: '',
      adminPhone: '+91 ',
      status: 'Active',
      deviceId: `DEV-0${db.branches.length + 1}`,
      deviceName: 'BioScan Pro Terminal',
    });
    setModalOpen(true);
  };

  const openEdit = (b: BranchRecord) => {
    setEditing(b);
    setForm({
      code: b.code,
      name: b.name,
      address: b.address,
      contactNumber: b.contactNumber,
      adminName: b.adminName,
      adminEmail: b.adminEmail,
      adminPhone: b.adminPhone,
      status: b.status,
      deviceId: b.deviceId,
      deviceName: b.deviceName,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) updateBranch(editing.id, form);
    else addBranch(form);
    setModalOpen(false);
  };

  const monthPrefix = todayIso().slice(0, 7);
  const todayStr = todayIso();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Multi-Club Network"
        title="Branch Management"
        subtitle="Manage Kammanahalli, HRBR Layout, and branch administrator assignments."
        actions={
          <button type="button" onClick={openAdd} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Add Branch
          </button>
        }
      />

      <div className="grid xl:grid-cols-2 gap-6">
        {db.branches.map((b) => {
          const totalMembers = db.members.filter((m) => m.branchId === b.id).length;
          const totalTrainers = db.trainers.filter((t) => t.branchId === b.id).length;
          const monthRev = db.payments
            .filter((p) => p.branchId === b.id && p.type !== 'Refund' && p.date.startsWith(monthPrefix))
            .reduce((s, p) => s + p.amount, 0);
          const monthExp = db.expenses
            .filter((e) => e.branchId === b.id && e.date.startsWith(monthPrefix))
            .reduce((s, e) => s + e.amount, 0);
          const todayAtt = db.attendance.filter((a) => a.branchId === b.id && a.date === todayStr).length;
          const activeCount = db.members.filter((m) => m.branchId === b.id && m.status === 'Active').length;
          const activePct = Math.round((activeCount / Math.max(1, totalMembers)) * 100);
          const marginPct = monthRev > 0 ? Math.round(((monthRev - monthExp) / monthRev) * 100) : 0;

          return (
            <div key={b.id} className="gms-card rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 flex items-center justify-center text-[#E32636] shrink-0">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-white leading-none">
                        {b.name}
                      </h2>
                      <StatusBadge label={b.status} tone={b.status === 'Active' ? 'green' : 'grey'} />
                    </div>
                    <div className="text-xs text-[#A0A0A0] mt-1.5">Branch ID: {b.code}</div>
                  </div>
                </div>
                <button type="button" onClick={() => openEdit(b)} className={btnSecondaryCls}>
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-sm text-[#D4D4D4] border-y border-white/10 py-4">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-[#E32636] shrink-0 mt-0.5" />
                  <span>{b.address}</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-[#E32636] shrink-0" />
                    <span>{b.contactNumber}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#E32636] shrink-0" />
                    <span>Admin: <strong className="text-white">{b.adminName}</strong></span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="gms-well p-3 rounded-xl">
                  <Users className="h-4 w-4 text-[#E32636] mx-auto mb-1" />
                  <div className="text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-white">{totalMembers}</div>
                  <div className="text-[10px] uppercase text-[#A0A0A0]">Members</div>
                </div>
                <div className="gms-well p-3 rounded-xl">
                  <UserCheck className="h-4 w-4 text-[#E32636] mx-auto mb-1" />
                  <div className="text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-white">{totalTrainers}</div>
                  <div className="text-[10px] uppercase text-[#A0A0A0]">Trainers</div>
                </div>
                <div className="gms-well p-3 rounded-xl">
                  <Fingerprint className="h-4 w-4 text-[#E32636] mx-auto mb-1" />
                  <div className="text-[22px] font-semibold tracking-[-0.03em] tabular-nums text-white">{todayAtt}</div>
                  <div className="text-[10px] uppercase text-[#A0A0A0]">Today</div>
                </div>
                <div className="gms-well p-3 rounded-xl">
                  <IndianRupee className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
                  <div className="text-[19px] font-semibold tracking-[-0.025em] tabular-nums text-emerald-400">{formatINRCompact(monthRev)}</div>
                  <div className="text-[10px] uppercase text-[#A0A0A0]">Revenue</div>
                </div>
                <div className="gms-well p-3 rounded-xl">
                  <Receipt className="h-4 w-4 text-[#ff6b78] mx-auto mb-1" />
                  <div className="text-[19px] font-semibold tracking-[-0.025em] tabular-nums text-[#ff6b78]">{formatINRCompact(monthExp)}</div>
                  <div className="text-[10px] uppercase text-[#A0A0A0]">Expenses</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="gms-well rounded-xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8E8E93]">Active Members</span>
                    <span className="font-semibold text-white tabular-nums">{activeCount}/{totalMembers} ({activePct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full rounded-full bg-[#E32636]" style={{ width: `${activePct}%` }} />
                  </div>
                </div>
                <div className="gms-well rounded-xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8E8E93]">Monthly Margin</span>
                    <span className="font-semibold text-emerald-400 tabular-nums">{marginPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(0, Math.min(100, marginPct))}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setViewing(b)} className={btnSecondaryCls}>
                  View Branch Details
                </button>
                <Link to="/owner/reports" className={btnPrimaryCls}>
                  View Branch Reports
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Branch — ${editing.name}` : 'Add New Branch'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Branch Name">
              <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Branch Code / ID">
              <input required className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </Field>
          </div>
          <Field label="Full Address">
            <input required className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Contact Number">
              <input required className={inputCls} value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} />
            </Field>
            <Field label="Branch Status">
              <select className={selectCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="pt-3 border-t border-white/10">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#E32636] mb-3">
              Assign Vice Admin
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Admin Name">
                <input required className={inputCls} value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} />
              </Field>
              <Field label="Admin Email">
                <input type="email" required className={inputCls} value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />
              </Field>
              <Field label="Admin Phone">
                <input required className={inputCls} value={form.adminPhone} onChange={(e) => setForm({ ...form, adminPhone: e.target.value })} />
              </Field>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Changes' : 'Create Branch'}</button>
          </div>
        </form>
      </Modal>

      {/* View Branch Modal */}
      <Modal open={!!viewing} title={viewing ? `${viewing.name} Overview` : ''} onClose={() => setViewing(null)}>
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="gms-well p-4 rounded-xl">
                <div className="text-[11px] uppercase text-[#A0A0A0]">Branch ID</div>
                <div className="text-white font-semibold mt-1">{viewing.code}</div>
              </div>
              <div className="gms-well p-4 rounded-xl">
                <div className="text-[11px] uppercase text-[#A0A0A0]">Fingerprint Device</div>
                <div className="text-white font-semibold mt-1">{viewing.deviceName} ({viewing.deviceId})</div>
              </div>
              <div className="gms-well p-4 rounded-xl sm:col-span-2">
                <div className="text-[11px] uppercase text-[#A0A0A0]">Address</div>
                <div className="text-white mt-1">{viewing.address}</div>
              </div>
              <div className="gms-well p-4 rounded-xl">
                <div className="text-[11px] uppercase text-[#A0A0A0]">Assigned Vice Admin</div>
                <div className="text-white font-semibold mt-1">{viewing.adminName}</div>
                <div className="text-xs text-[#A0A0A0]">{viewing.adminEmail}</div>
              </div>
              <div className="gms-well p-4 rounded-xl">
                <div className="text-[11px] uppercase text-[#A0A0A0]">Admin Contact</div>
                <div className="text-white font-semibold mt-1">{viewing.adminPhone}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
