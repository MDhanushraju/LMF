import { useState } from 'react';
import { Plus, UsersRound } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls } from '../../components/UiPrimitives';

export function TrainerGroups({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, saveGroupSession } = useGms();
  const { trainerId, branchId, myMembers } = useTrainerScope();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Functional', date: todayIso(), startTime: '06:30', durationMin: '45', maxCapacity: '8', notes: '' });

  const groups = (db.groupSessions ?? []).filter((g) => g.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Small-Group Coaching"
          title="Group Training"
          subtitle="Manage group classes with automatic capacity enforcement and attendance tracking."
          actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> New Group Session</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Manage small-group classes with automatic capacity caps and attendance tracking.</div>
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> New Group Session</button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {groups.map((g) => (
          <SectionCard key={g.id} title={g.name} subtitle={`${g.category} · ${formatDateDMY(g.date)} at ${g.startTime} (${g.durationMin} min)`} action={<StatusBadge label={g.status} tone={g.status === 'Completed' ? 'green' : 'amber'} />}>
            <div className="flex items-center gap-2 text-[13.5px] text-[#A0A0A0] mb-3">
              <UsersRound className="h-4 w-4 text-[#E32636]" />
              Capacity: <strong className="text-white">{g.memberIds.length} / {g.maxCapacity}</strong> members
            </div>
            <div className="flex flex-wrap gap-2">
              {myMembers.map((m) => {
                const enrolled = g.memberIds.includes(m.id);
                const full = !enrolled && g.memberIds.length >= g.maxCapacity;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={full}
                    onClick={() => {
                      const next = enrolled ? g.memberIds.filter((x) => x !== m.id) : [...g.memberIds, m.id];
                      saveGroupSession({ ...g, memberIds: next });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[12.5px] border cursor-pointer ${
                      enrolled ? 'bg-[#E32636]/20 border-[#E32636] text-white' : 'bg-[#121214] border-white/10 text-[#A0A0A0] disabled:opacity-40'
                    }`}
                  >
                    {m.fullName}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[13px] text-[#8E8E93]">{g.notes}</p>
          </SectionCard>
        ))}
      </div>

      <Modal open={modalOpen} title="Create Group Session" onClose={() => setModalOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={(e) => { e.preventDefault(); saveGroupSession({ trainerId, branchId, ...form, durationMin: Number(form.durationMin) || 45, maxCapacity: Number(form.maxCapacity) || 8, memberIds: [], attendedIds: [], status: 'Scheduled' }); setModalOpen(false); }} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Session Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category"><input required className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Start Time"><input type="time" required className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
            <Field label="Duration (min)"><input type="number" className={inputCls} value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} /></Field>
            <Field label="Max Capacity"><input type="number" min={1} className={inputCls} value={form.maxCapacity} onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Create Group</button></div>
        </form>
      </Modal>
    </div>
  );
}
