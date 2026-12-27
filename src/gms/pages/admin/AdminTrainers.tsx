import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Star, Users, ArrowUpRight, Edit3 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls } from '../../components/UiPrimitives';

export function AdminTrainers() {
  const { db, addTrainer, updateTrainer, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const trainers = useMemo(() => db.trainers.filter((t) => t.branchId === branchId), [db.trainers, branchId]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    dob: '1994-05-10',
    specialization: 'Strength & Conditioning',
    joiningDate: todayIso(),
    monthlySalary: '30000',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateTrainer(editingId, {
        name: form.name,
        phone: form.phone,
        email: form.email,
        specialization: form.specialization,
      });
      logActivity({
        user: user?.name ?? 'Vice Admin',
        role: 'admin',
        branchId,
        action: 'Trainer Updated',
        recordId: editingId,
        summary: `Updated profile details for ${form.name}.`,
      });
    } else {
      addTrainer({
        name: form.name,
        phone: form.phone,
        email: form.email,
        dob: form.dob,
        branchId,
        joiningDate: form.joiningDate,
        specialization: form.specialization,
        monthlySalary: Math.max(0, Number(form.monthlySalary) || 30000),
        status: 'Active',
      });
      logActivity({
        user: user?.name ?? 'Vice Admin',
        role: 'admin',
        branchId,
        action: 'Trainer Added',
        recordId: form.email,
        summary: `Onboarded trainer ${form.name} at ${branch?.name}.`,
      });
    }
    setModalOpen(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Coaching`}
        title="Branch Trainers"
        subtitle="Manage coaches, assigned members, and attendance. Salary payments live under Finance → Trainer Salaries."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ name: '', phone: '', email: '', dob: '1994-05-10', specialization: 'Strength & Conditioning', joiningDate: todayIso(), monthlySalary: '30000' });
              setModalOpen(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="h-4 w-4" /> Add Trainer
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {trainers.map((t) => {
          const assigned = db.members.filter((m) => m.assignedTrainerId === t.id && m.branchId === branchId).length;
          return (
            <div key={t.id} className="gms-card rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-lg font-bold text-white shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <h3 className="text-[18px] font-semibold text-white">{t.name}</h3>
                    <div className="text-[13px] text-[#E32636] font-medium">{t.specialization}</div>
                    <div className="text-[12px] text-[#8E8E93] mt-0.5">{t.id} · Joined {formatDateDMY(t.joiningDate)}</div>
                  </div>
                </div>
                <StatusBadge label={t.status} tone={t.status === 'Active' ? 'green' : 'amber'} />
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="gms-well rounded-xl p-3">
                  <div className="text-[11px] text-[#8E8E93] inline-flex items-center gap-1"><Users className="h-3 w-3" /> Assigned</div>
                  <div className="text-[17px] font-bold text-white mt-0.5 tabular-nums">{assigned}</div>
                </div>
                <div className="gms-well rounded-xl p-3">
                  <div className="text-[11px] text-[#8E8E93]">Attendance</div>
                  <div className="text-[17px] font-bold text-emerald-400 mt-0.5 tabular-nums">{t.attendanceRate}%</div>
                </div>
                <div className="gms-well rounded-xl p-3">
                  <div className="text-[11px] text-[#8E8E93] inline-flex items-center gap-1"><Star className="h-3 w-3" /> Rating</div>
                  <div className="text-[17px] font-bold text-amber-300 mt-0.5 tabular-nums">{t.rating}</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1 border-t border-white/[0.06]">
                <Link to={`/admin/trainers/${t.id}`} className={`${btnSecondaryCls} flex-1`}>
                  View Profile <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(t.id);
                    setForm({ name: t.name, phone: t.phone, email: t.email, dob: t.dob, specialization: t.specialization, joiningDate: t.joiningDate, monthlySalary: String(t.monthlySalary) });
                    setModalOpen(true);
                  }}
                  className="h-11 w-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] flex items-center justify-center text-white cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} title={editingId ? 'Edit Trainer Details' : 'Add Branch Trainer'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Phone"><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email"><input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Specialization"><input required className={inputCls} value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></Field>
            {!editingId && (
              <>
                <Field label="Joining Date"><input type="date" className={inputCls} value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} /></Field>
                <Field label="Proposed Base Salary (₹)"><input type="number" className={inputCls} value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })} /></Field>
              </>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{editingId ? 'Save Changes' : 'Add Trainer'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
