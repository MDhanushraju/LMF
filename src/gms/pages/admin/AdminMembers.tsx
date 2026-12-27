import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Download, Eye, Edit3, ArrowRightLeft } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { exportCsv, formatDateDMY, formatINR, todayIso } from '../../utils';
import {
  Field,
  Modal,
  PageHeader,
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

export function AdminMembers() {
  const { db, addMember, logActivity, submitApprovalRequest } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [payFilter, setPayFilter] = useState('ALL');
  const [addOpen, setAddOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<string | null>(null);
  const [transferReason, setTransferReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const branchMembers = useMemo(() => db.members.filter((m) => m.branchId === branchId), [db.members, branchId]);
  const branchTrainers = useMemo(() => db.trainers.filter((t) => t.branchId === branchId), [db.trainers, branchId]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchMembers.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (payFilter !== 'ALL' && m.paymentStatus !== payFilter) return false;
      if (q && !`${m.id} ${m.fullName} ${m.phone} ${m.email}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [branchMembers, search, statusFilter, payFilter]);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    dob: '1996-01-01',
    address: branch?.name ? `${branch.name}, Bengaluru` : '',
    emergencyContact: '',
    planId: db.plans[0]?.id ?? '',
    assignedTrainerId: branchTrainers[0]?.id ?? '',
    amountPaid: String(db.plans[0]?.price ?? 0),
    fitnessGoal: 'Strength & Conditioning',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPhone = form.phone.replace(/\s+/g, '');
    const cleanEmail = form.email.trim().toLowerCase();
    const dup = db.members.find(
      (m) => m.email.toLowerCase() === cleanEmail || m.phone.replace(/\s+/g, '') === cleanPhone
    );
    if (dup) {
      setError(`Duplicate detected: ${dup.fullName} (${dup.id}) already uses this phone or email.`);
      return;
    }

    const plan = db.plans.find((p) => p.id === form.planId) ?? db.plans[0];
    const start = todayIso();
    const exp = new Date();
    exp.setMonth(exp.getMonth() + (plan?.durationMonths ?? 1));
    const expiryDate = `${exp.getFullYear()}-${String(exp.getMonth() + 1).padStart(2, '0')}-${String(exp.getDate()).padStart(2, '0')}`;

    const created = addMember({
      fullName: form.fullName.trim(),
      gender: form.gender,
      phone: form.phone.trim(),
      email: cleanEmail,
      dob: form.dob,
      address: form.address.trim(),
      emergencyContact: form.emergencyContact.trim() || form.phone.trim(),
      registrationDate: start,
      branchId, // strictly locked to Vice Admin's branch
      assignedTrainerId: form.assignedTrainerId || null,
      planId: plan?.id ?? 'PLAN-1M',
      planStartDate: start,
      expiryDate,
      status: 'Active',
      planAmount: plan?.price ?? 0,
      amountPaid: Math.max(0, Math.min(plan?.price ?? 0, Number(form.amountPaid) || 0)),
      weightKg: 70,
      targetWeightKg: 66,
      fitnessGoal: form.fitnessGoal,
      ptActive: false,
      trainerNotes: '',
      totalVisits: 0,
      lastVisitDate: start,
    });

    logActivity({
      user: user?.name ?? 'Vice Admin',
      role: 'admin',
      branchId,
      action: 'Member Registered',
      recordId: created.id,
      summary: `Registered ${created.fullName} under ${plan?.name ?? 'plan'} at ${branch?.name}.`,
    });

    setAddOpen(false);
    showToast(`Registered ${created.fullName} (${created.id})`);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = branchMembers.find((x) => x.id === transferTarget);
    if (!m) return;
    submitApprovalRequest({
      type: 'Branch Transfer',
      branchId,
      requestedBy: user?.name ?? 'Vice Admin',
      requestedByRole: 'admin',
      recordId: m.id,
      description: `Request transfer for ${m.fullName} (${m.id}) to another branch. Reason: ${transferReason}`,
    });
    setTransferTarget(null);
    setTransferReason('');
    showToast(`Transfer approval request sent to Owner for ${m.fullName}.`);
  };

  const handleExport = () => {
    exportCsv(
      `${branch?.code ?? 'branch'}-members-${todayIso()}.csv`,
      ['Member ID', 'Name', 'Phone', 'Email', 'Plan', 'Status', 'Paid', 'Pending', 'Expiry'],
      rows.map((m) => [
        m.id,
        m.fullName,
        m.phone,
        m.email,
        db.plans.find((p) => p.id === m.planId)?.name ?? m.planId,
        m.status,
        m.amountPaid,
        m.pendingAmount,
        formatDateDMY(m.expiryDate),
      ])
    );
  };

  return (
    <div className="space-y-6 w-full">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] text-white shadow-2xl">
          {toast}
        </div>
      )}

      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Members`}
        title="Member Directory"
        subtitle="Register, renew, and manage members assigned strictly to your club."
        actions={
          <>
            <button type="button" onClick={handleExport} className={btnSecondaryCls}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button" onClick={() => { setError(null); setAddOpen(true); }} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Add Member
            </button>
          </>
        }
      />

      <SectionCard padded={false}>
        <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, ID, phone, or email..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCompactCls}>
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className={selectCompactCls}>
            <option value="ALL">All Payments</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr>
                <th className={tableThCls}>Member</th>
                <th className={tableThCls}>Contact</th>
                <th className={tableThCls}>Plan &amp; Expiry</th>
                <th className={`${tableThCls} text-right`}>Paid / Pending</th>
                <th className={tableThCls}>Status</th>
                <th className={`${tableThCls} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No branch members match your filter.</td></tr>
              ) : rows.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className={tableTdCls}>
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 rounded-xl bg-[#E32636]/15 border border-[#E32636]/30 text-[#ff6b78] font-bold text-[13px] flex items-center justify-center shrink-0">
                        {m.initials}
                      </span>
                      <div>
                        <div className="font-semibold text-white">{m.fullName}</div>
                        <div className="text-[12px] font-mono text-[#8E8E93]">{m.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className={tableTdCls}>
                    <div className="text-[#E4E4E7]">{m.phone}</div>
                    <div className="text-[12px] text-[#8E8E93]">{m.email}</div>
                  </td>
                  <td className={tableTdCls}>
                    <div className="text-white font-medium">{db.plans.find((p) => p.id === m.planId)?.name ?? m.planId}</div>
                    <div className="text-[12px] text-[#8E8E93]">Exp {formatDateDMY(m.expiryDate)}</div>
                  </td>
                  <td className={`${tableTdCls} text-right tabular-nums`}>
                    <div className="text-emerald-400 font-semibold">{formatINR(m.amountPaid)}</div>
                    <div className={`text-[12px] ${m.pendingAmount > 0 ? 'text-[#ff6b78]' : 'text-[#8E8E93]'}`}>
                      {m.pendingAmount > 0 ? `${formatINR(m.pendingAmount)} due` : 'Settled'}
                    </div>
                  </td>
                  <td className={tableTdCls}>
                    <StatusBadge label={m.status} tone={m.status === 'Active' ? 'green' : m.status === 'Expired' ? 'red' : 'grey'} />
                  </td>
                  <td className={`${tableTdCls} text-right whitespace-nowrap`}>
                    <div className="inline-flex items-center gap-1.5">
                      <Link to={`/admin/members/${m.id}`} title="View Profile" className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] inline-flex items-center justify-center text-white">
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link to={`/admin/members/${m.id}`} title="Edit Profile" className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] inline-flex items-center justify-center text-white">
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        title="Request branch transfer (Owner approval)"
                        onClick={() => setTransferTarget(m.id)}
                        className="h-9 w-9 rounded-lg bg-white/[0.05] hover:bg-amber-500/20 border border-white/[0.1] hover:border-amber-500/40 inline-flex items-center justify-center text-[#D4D4D8] hover:text-amber-300 cursor-pointer"
                      >
                        <ArrowRightLeft className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Add Member Modal */}
      <Modal open={addOpen} title="Register Branch Member" subtitle={`Automatically assigned to ${branch?.name}`} onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 text-[14px] text-[#ff6b78]">{error}</div>}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name"><input required className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
            <Field label="Phone Number"><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email Address"><input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Gender">
              <select className={selectCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Date of Birth"><input type="date" required className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></Field>
            <Field label="Assigned Trainer">
              <select className={selectCls} value={form.assignedTrainerId} onChange={(e) => setForm({ ...form, assignedTrainerId: e.target.value })}>
                <option value="">Unassigned</option>
                {branchTrainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <Field label="Membership Plan">
              <select
                className={selectCls}
                value={form.planId}
                onChange={(e) => {
                  const p = db.plans.find((x) => x.id === e.target.value);
                  setForm({ ...form, planId: e.target.value, amountPaid: String(p?.price ?? 0) });
                }}
              >
                {db.plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatINR(p.price)}</option>)}
              </select>
            </Field>
            <Field label="Amount Paid Now (₹)"><input type="number" min={0} className={inputCls} value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} /></Field>
          </div>
          <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Register Member</button>
          </div>
        </form>
      </Modal>

      {/* Branch Transfer Request Modal */}
      <Modal open={Boolean(transferTarget)} title="Request Branch Transfer" subtitle="Requires Owner approval before moving a member." onClose={() => setTransferTarget(null)} maxWidth="max-w-md">
        <form onSubmit={handleTransferSubmit} className="space-y-4">
          <Field label="Reason for Transfer">
            <textarea required rows={3} className={`${inputCls} h-auto py-3`} placeholder="e.g., Member relocated near HRBR Layout..." value={transferReason} onChange={(e) => setTransferReason(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setTransferTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Approval Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
