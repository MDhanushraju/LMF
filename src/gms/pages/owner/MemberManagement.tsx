import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Download, Eye, Edit3, UserX, ChevronLeft, ChevronRight } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { MemberRecord, MembershipStatus, PaymentStatus } from '../../types';
import { exportCsv, formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

const PAGE_SIZE = 20;

export function MemberManagement() {
  const { db, addMember, updateMember, deactivateMember } = useGms();
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MembershipStatus>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MemberRecord | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    gender: 'Male' as MemberRecord['gender'],
    phone: '+91 ',
    email: '',
    dob: '1995-01-01',
    address: '',
    emergencyContact: '+91 ',
    branchId: 'BR-KMN',
    assignedTrainerId: '',
    planId: db.plans[0]?.id ?? 'PLAN-M1',
    planStartDate: todayIso(),
    expiryDate: todayIso(),
    status: 'Active' as MembershipStatus,
    planAmount: db.plans[0]?.price ?? 2500,
    amountPaid: db.plans[0]?.price ?? 2500,
    weightKg: 70,
    targetWeightKg: 66,
    fitnessGoal: 'Strength & Conditioning',
    ptActive: false,
    trainerNotes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.members.filter((m) => {
      if (branchFilter !== 'ALL' && m.branchId !== branchFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL' && m.paymentStatus !== paymentFilter) return false;
      if (q) {
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.members, search, branchFilter, statusFilter, paymentFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;
  const planName = (id: string) => db.plans.find((p) => p.id === id)?.name ?? id;
  const trainerName = (id: string | null) =>
    id ? db.trainers.find((t) => t.id === id)?.name ?? '—' : 'Unassigned';

  const openAdd = () => {
    setEditing(null);
    const plan = db.plans[0];
    const start = new Date();
    const exp = new Date(start);
    exp.setMonth(exp.getMonth() + (plan?.durationMonths ?? 1));
    setForm({
      fullName: '',
      gender: 'Male',
      phone: '+91 ',
      email: '',
      dob: '1995-05-15',
      address: '',
      emergencyContact: '+91 ',
      branchId: 'BR-KMN',
      assignedTrainerId: '',
      planId: plan?.id ?? 'PLAN-M1',
      planStartDate: todayIso(),
      expiryDate: exp.toISOString().slice(0, 10),
      status: 'Active',
      planAmount: plan?.price ?? 2500,
      amountPaid: plan?.price ?? 2500,
      weightKg: 70,
      targetWeightKg: 66,
      fitnessGoal: 'General Fitness & Mobility',
      ptActive: false,
      trainerNotes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: MemberRecord) => {
    setEditing(m);
    setForm({
      fullName: m.fullName,
      gender: m.gender,
      phone: m.phone,
      email: m.email,
      dob: m.dob,
      address: m.address,
      emergencyContact: m.emergencyContact,
      branchId: m.branchId,
      assignedTrainerId: m.assignedTrainerId ?? '',
      planId: m.planId,
      planStartDate: m.planStartDate,
      expiryDate: m.expiryDate,
      status: m.status,
      planAmount: m.planAmount,
      amountPaid: m.amountPaid,
      weightKg: m.weightKg,
      targetWeightKg: m.targetWeightKg,
      fitnessGoal: m.fitnessGoal,
      ptActive: m.ptActive,
      trainerNotes: m.trainerNotes,
    });
    setModalOpen(true);
  };

  const handlePlanChange = (planId: string) => {
    const plan = db.plans.find((p) => p.id === planId);
    if (!plan) return;
    const exp = new Date(form.planStartDate);
    exp.setMonth(exp.getMonth() + plan.durationMonths);
    setForm((prev) => ({
      ...prev,
      planId,
      planAmount: plan.price,
      amountPaid: editing ? prev.amountPaid : plan.price,
      expiryDate: exp.toISOString().slice(0, 10),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    const payload = {
      ...form,
      assignedTrainerId: form.assignedTrainerId || null,
      registrationDate: editing ? editing.registrationDate : todayIso(),
      totalVisits: editing ? editing.totalVisits : 0,
      lastVisitDate: editing ? editing.lastVisitDate : todayIso(),
    };
    if (editing) updateMember(editing.id, payload);
    else addMember(payload);
    setModalOpen(false);
  };

  const handleExport = () => {
    exportCsv(
      `lmf-members-${todayIso()}.csv`,
      ['Member ID', 'Full Name', 'Phone', 'DOB', 'Branch', 'Membership', 'Trainer', 'Expiry Date', 'Status', 'Payment Status', 'Pending (INR)'],
      filtered.map((m) => [
        m.id,
        m.fullName,
        m.phone,
        formatDateDMY(m.dob),
        branchName(m.branchId),
        planName(m.planId),
        trainerName(m.assignedTrainerId),
        formatDateDMY(m.expiryDate),
        m.status,
        m.paymentStatus,
        m.pendingAmount,
      ])
    );
  };

  const payTone = (s: PaymentStatus) =>
    s === 'Paid' ? 'green' : s === 'Partial' ? 'amber' : s === 'Refunded' ? 'blue' : 'red';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CRM Directory"
        title="Member Management"
        subtitle={`${filtered.length} matching ${filtered.length === 1 ? 'record' : 'records'} out of ${db.members.length} centralized ${db.members.length === 1 ? 'member' : 'members'}.`}
        actions={
          <>
            <button type="button" onClick={handleExport} className={btnSecondaryCls}>
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Add Member
            </button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="gms-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-[#A0A0A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, Member ID, or phone..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }} className={selectCls}>
          <option value="ALL">All Branches</option>
          {db.branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as 'ALL' | MembershipStatus); setPage(1); }} className={selectCls}>
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Expired">Expired</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value as 'ALL' | PaymentStatus); setPage(1); }} className={selectCls}>
          <option value="ALL">All Payments</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {/* Directory Table */}
      <div className="gms-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px] min-w-[880px]">
            <thead className="bg-[#151517] border-b border-white/[0.07] text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
              <tr>
                <th className="py-3.5 px-3">Member</th>
                <th className="py-3.5 px-3">Contact</th>
                <th className="py-3.5 px-3">Branch</th>
                <th className="py-3.5 px-3">Plan</th>
                <th className="py-3.5 px-3">Trainer</th>
                <th className="py-3.5 px-3">Expiry</th>
                <th className="py-3.5 px-3">Payment</th>
                <th className="py-3.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {pageRows.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-[#171717] border border-white/15 flex items-center justify-center text-[12px] font-bold text-[#E32636] shrink-0">
                        {m.initials}
                      </div>
                      <div className="min-w-0">
                        <Link to={`/owner/members/${m.id}`} className="font-semibold text-[15px] text-white hover:text-[#E32636] transition-colors block truncate">
                          {m.fullName}
                        </Link>
                        <div className="text-[12px] font-mono text-[#8E8E93] whitespace-nowrap">
                          {m.id} · <span className="font-sans">{m.status}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="text-[#E4E4E7] text-[14px]">{m.phone}</div>
                    <div className="text-[12px] text-[#8E8E93]">DOB {formatDateDMY(m.dob)}</div>
                  </td>
                  <td className="py-3.5 px-3 text-[#E4E4E7] whitespace-nowrap text-[14px]">{branchName(m.branchId)}</td>
                  <td className="py-3.5 px-3 text-white text-[14px] whitespace-nowrap">{planName(m.planId)}</td>
                  <td className="py-3.5 px-3 text-[#B4B4BC] whitespace-nowrap text-[14px]">{trainerName(m.assignedTrainerId)}</td>
                  <td className="py-3.5 px-3 text-[#E4E4E7] whitespace-nowrap text-[14px] tabular-nums">{formatDateDMY(m.expiryDate)}</td>
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col gap-1 items-start">
                      <StatusBadge label={m.paymentStatus} tone={payTone(m.paymentStatus)} />
                      {m.pendingAmount > 0 && (
                        <span className="text-[12px] text-[#ff6b78] font-medium whitespace-nowrap">Due {formatINR(m.pendingAmount)}</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/owner/members/${m.id}`}
                        className="h-9 w-9 rounded-lg bg-[#171717] border border-white/12 hover:border-[#E32636] flex items-center justify-center text-white transition-colors"
                        title="View Profile"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="h-9 w-9 rounded-lg bg-[#171717] border border-white/12 hover:border-[#E32636] flex items-center justify-center text-white transition-colors cursor-pointer"
                        title="Edit Member"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {m.status !== 'Inactive' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Deactivate ${m.fullName}?`)) deactivateMember(m.id);
                          }}
                          className="h-9 w-9 rounded-lg bg-[#171717] border border-white/12 hover:border-[#E32636] flex items-center justify-center text-[#ff6b78] transition-colors cursor-pointer"
                          title="Deactivate Member"
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A0A0A0]">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 rounded-lg bg-[#171717] border border-white/15 disabled:opacity-40 inline-flex items-center gap-1 text-white cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <span className="px-2 text-white font-semibold">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 rounded-lg bg-[#171717] border border-white/15 disabled:opacity-40 inline-flex items-center gap-1 text-white cursor-pointer"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Member Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.fullName}` : 'Register New Member'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name">
              <input required className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Phone Number">
              <input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Date of Birth">
              <input type="date" required className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </Field>
            <Field label="Gender">
              <select className={selectCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as MemberRecord['gender'] })}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Emergency Contact">
              <input className={inputCls} value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
            </Field>
            <Field label="Home Branch">
              <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Assigned Trainer">
              <select className={selectCls} value={form.assignedTrainerId} onChange={(e) => setForm({ ...form, assignedTrainerId: e.target.value })}>
                <option value="">Unassigned</option>
                {db.trainers.filter((t) => t.branchId === form.branchId).map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.specialization})</option>
                ))}
              </select>
            </Field>
            <Field label="Membership Plan">
              <select className={selectCls} value={form.planId} onChange={(e) => handlePlanChange(e.target.value)}>
                {db.plans.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — {formatINR(p.price)}</option>
                ))}
              </select>
            </Field>
            <Field label="Expiry Date">
              <input type="date" required className={inputCls} value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </Field>
            <Field label="Plan Amount (INR)">
              <input type="number" className={inputCls} value={form.planAmount} onChange={(e) => setForm({ ...form, planAmount: Number(e.target.value) })} />
            </Field>
            <Field label="Amount Paid (INR)">
              <input type="number" className={inputCls} value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Address">
            <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editing ? 'Save Changes' : 'Register Member'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
