import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Users, Star, Phone, Mail, Calendar, ArrowUpRight } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { TrainerRecord } from '../../types';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

export function TrainerManagement() {
  const { db, addTrainer, updateTrainer, assignMemberTrainer } = useGms();
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainerRecord | null>(null);
  const [viewing, setViewing] = useState<TrainerRecord | null>(null);
  const [assignMemberId, setAssignMemberId] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '+91 ',
    email: '',
    dob: '1994-01-01',
    branchId: 'BR-KMN',
    joiningDate: todayIso(),
    specialization: 'Strength & Conditioning',
    monthlySalary: 35000,
    status: 'Active' as TrainerRecord['status'],
  });

  const trainers = db.trainers.filter(
    (t) => branchFilter === 'ALL' || t.branchId === branchFilter
  );
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      phone: '+91 ',
      email: '',
      dob: '1994-01-01',
      branchId: 'BR-KMN',
      joiningDate: todayIso(),
      specialization: 'Strength & Conditioning',
      monthlySalary: 35000,
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (t: TrainerRecord) => {
    setEditing(t);
    setForm({
      name: t.name,
      phone: t.phone,
      email: t.email,
      dob: t.dob,
      branchId: t.branchId,
      joiningDate: t.joiningDate,
      specialization: t.specialization,
      monthlySalary: t.monthlySalary,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) updateTrainer(editing.id, form);
    else addTrainer(form);
    setModalOpen(false);
  };

  const unassignedMembers = viewing
    ? db.members.filter((m) => m.branchId === viewing.branchId && m.assignedTrainerId !== viewing.id).slice(0, 60)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Coaching Roster"
        title="Trainer Management"
        subtitle={`${trainers.length} coaching ${trainers.length === 1 ? 'professional' : 'professionals'} across both branches.`}
        actions={
          <>
            <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectCompactCls}>
              <option value="ALL">All Branches</option>
              {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button type="button" onClick={openAdd} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Add Trainer
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {trainers.map((t) => {
          const assignedCount = db.members.filter((m) => m.assignedTrainerId === t.id).length;
          return (
            <div key={t.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="h-12 w-12 rounded-xl bg-[#E32636] flex items-center justify-center text-[19px] font-semibold tracking-[-0.025em] tabular-nums text-white shrink-0">
                    {t.initials}
                  </div>
                  <StatusBadge
                    label={t.status}
                    tone={t.status === 'Active' ? 'green' : t.status === 'On Leave' ? 'amber' : 'grey'}
                  />
                </div>
                <div>
                  <Link
                    to={`/owner/trainers/${t.id}`}
                    className="inline-flex items-center gap-1.5 text-[18px] font-semibold tracking-[-0.02em] text-white hover:text-[#E32636] transition-colors leading-none"
                  >
                    {t.name}
                    <ArrowUpRight className="h-4 w-4 text-[#7F7F87]" />
                  </Link>
                  <div className="text-xs font-semibold text-[#E32636] mt-1">{t.specialization}</div>
                  <div className="text-[11px] text-[#A0A0A0] mt-0.5">{t.id} · {branchName(t.branchId)}</div>
                </div>
                <div className="space-y-1.5 text-xs text-[#D4D4D4] pt-2 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#E32636]" />{t.phone}</div>
                  <div className="flex items-center gap-2 truncate"><Mail className="h-3.5 w-3.5 text-[#E32636] shrink-0" /><span className="truncate">{t.email}</span></div>
                  <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-[#E32636]" />Joined {formatDateDMY(t.joiningDate)}</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="gms-well p-2 rounded-lg">
                    <div className="text-sm font-bold text-white inline-flex items-center gap-1"><Users className="h-3 w-3 text-[#E32636]" />{assignedCount}</div>
                    <div className="text-[9px] uppercase text-[#A0A0A0]">Members</div>
                  </div>
                  <div className="gms-well p-2 rounded-lg">
                    <div className="text-sm font-bold text-white">{t.attendanceRate}%</div>
                    <div className="text-[9px] uppercase text-[#A0A0A0]">Attend.</div>
                  </div>
                  <div className="gms-well p-2 rounded-lg">
                    <div className="text-sm font-bold text-amber-300 inline-flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-300" />{t.rating}</div>
                    <div className="text-[9px] uppercase text-[#A0A0A0]">Rating</div>
                  </div>
                </div>
                <div className="text-xs flex items-center justify-between text-[#A0A0A0]">
                  <span>Monthly Salary</span>
                  <span className="font-bold text-white">{formatINR(t.monthlySalary)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setViewing(t)} className={btnSecondaryCls}>View &amp; Assign</button>
                  <button type="button" onClick={() => openEdit(t)} className={btnPrimaryCls}><Edit3 className="h-3.5 w-3.5" />Edit</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Add Trainer'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Specialization"><input required className={inputCls} value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></Field>
            <Field label="Phone"><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email"><input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Date of Birth"><input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></Field>
            <Field label="Joining Date"><input type="date" className={inputCls} value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} /></Field>
            <Field label="Branch">
              <select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Monthly Salary (INR)"><input type="number" className={inputCls} value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: Number(e.target.value) })} /></Field>
            <Field label="Employment Status">
              <select className={selectCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TrainerRecord['status'] })}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Trainer</button>
          </div>
        </form>
      </Modal>

      {/* View & Assign Modal */}
      <Modal open={!!viewing} title={viewing ? `${viewing.name} — Assigned Members` : ''} onClose={() => setViewing(null)}>
        {viewing && (
          <div className="space-y-5">
            <div className="flex gap-2">
              <select value={assignMemberId} onChange={(e) => setAssignMemberId(e.target.value)} className={selectCls}>
                <option value="">Select member to assign...</option>
                {unassignedMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (assignMemberId) {
                    assignMemberTrainer(assignMemberId, viewing.id);
                    setAssignMemberId('');
                  }
                }}
                className={btnPrimaryCls}
              >
                Assign
              </button>
            </div>

            <div className="max-h-[340px] overflow-y-auto space-y-2">
              {db.members.filter((m) => m.assignedTrainerId === viewing.id).map((m) => (
                <div key={m.id} className="gms-well px-4 py-2.5 rounded-xl flex items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="text-white font-medium">{m.fullName}</div>
                    <div className="text-xs text-[#A0A0A0]">{m.id} · {m.fitnessGoal}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => assignMemberTrainer(m.id, null)}
                    className="text-xs text-[#ff6b78] hover:underline cursor-pointer"
                  >
                    Unassign
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
