import { useMemo, useState } from 'react';
import { Calendar, Plus, UsersRound } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls } from '../../components/UiPrimitives';

export function MemberSchedule() {
  const { db, saveTrainingSession, saveGroupSession } = useGms();
  const { member, memberId, branch, trainer, activeReplacement, mySessions } = useMemberScope();
  const [view, setView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ workoutType: 'Personal Training Session', date: todayIso(), startTime: '17:00', endTime: '18:00', notes: '' });

  const today = todayIso();
  const filtered = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    return mySessions.filter((s) => {
      if (view === 'daily') return s.date === today;
      if (view === 'weekly') {
        const diff = (new Date(`${s.date}T00:00:00`).getTime() - now.getTime()) / 86400000;
        return diff >= -3 && diff <= 7;
      }
      return s.date.startsWith(today.slice(0, 7));
    });
  }, [mySessions, view, today]);

  const branchGroups = (db.groupSessions ?? []).filter((g) => g.branchId === member?.branchId);

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!member || member.status !== 'Active') {
      setErr('Your membership must be active to book a session.');
      return;
    }
    if (!trainer) {
      setErr('No trainer assigned yet. Contact branch administration first.');
      return;
    }
    const res = saveTrainingSession({
      trainerId: activeReplacement?.trainer.id ?? trainer.id,
      memberId,
      branchId: member.branchId,
      workoutType: form.workoutType,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      durationMin: 60,
      status: 'Scheduled',
      exercisesCompleted: [],
      notes: form.notes || 'Requested by member',
    });
    if (!res.ok) {
      setErr(res.error ?? 'Slot unavailable.');
      return;
    }
    setModalOpen(false);
    setMsg('Training session booked with conflict verification.');
    window.setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.name ?? 'Club'} Calendar`}
        title="My Schedule"
        subtitle="Track personal training sessions, group classes, and any approved temporary trainer replacements."
        actions={
          <button type="button" onClick={() => { setErr(null); setModalOpen(true); }} className={btnPrimaryCls} disabled={member?.status !== 'Active'}>
            <Plus className="h-4 w-4" /> Request Session
          </button>
        }
      />

      {msg && <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-[13.5px] text-emerald-300">{msg}</div>}

      <SegmentedControl<'daily' | 'weekly' | 'monthly'>
        layoutId="member-cal-view"
        value={view}
        onChange={setView}
        options={[{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }]}
      />

      <SectionCard title={`${view.charAt(0).toUpperCase() + view.slice(1)} Training Sessions`} action={<Calendar className="h-4 w-4 text-[#E32636]" />}>
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-[#8E8E93]">No sessions in this view.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => {
              const coach = db.trainers.find((t) => t.id === s.trainerId);
              return (
                <div key={s.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">{s.workoutType}</div>
                    <div className="text-[13px] text-[#A0A0A0]">
                      {formatDateDMY(s.date)} · {s.startTime}–{s.endTime} · Trainer: <strong className="text-white">{coach?.name ?? 'Coach'}</strong>
                      {activeReplacement && s.trainerId === activeReplacement.trainer.id ? ' (Approved Replacement)' : ''}
                    </div>
                  </div>
                  <StatusBadge label={s.status} tone={s.status === 'Completed' ? 'green' : s.status === 'Cancelled' ? 'red' : 'amber'} />
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Available Group Classes" subtitle="Capacity-checked branch sessions" action={<UsersRound className="h-4 w-4 text-[#E32636]" />}>
        {branchGroups.length === 0 ? (
          <div className="py-6 text-center text-[#8E8E93]">No group sessions scheduled at your branch.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {branchGroups.map((g) => {
              const enrolled = g.memberIds.includes(memberId);
              const full = !enrolled && g.memberIds.length >= g.maxCapacity;
              return (
                <div key={g.id} className="gms-well rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <div className="font-semibold text-white text-[15.5px]">{g.name}</div>
                      <StatusBadge label={`${g.memberIds.length}/${g.maxCapacity}`} tone={full ? 'red' : 'green'} />
                    </div>
                    <div className="text-[12.5px] text-[#A0A0A0] mt-1">{g.category} · {formatDateDMY(g.date)} at {g.startTime} ({g.durationMin}m)</div>
                  </div>
                  <button
                    type="button"
                    disabled={full || member?.status !== 'Active'}
                    onClick={() => {
                      const next = enrolled ? g.memberIds.filter((x) => x !== memberId) : [...g.memberIds, memberId];
                      saveGroupSession({ ...g, memberIds: next });
                    }}
                    className={enrolled ? btnSecondaryCls : btnPrimaryCls}
                  >
                    {enrolled ? 'Leave Class' : full ? 'Class Full' : 'Book Class'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <Modal open={modalOpen} title="Request Personal Training Session" onClose={() => setModalOpen(false)} maxWidth="max-w-md">
        <form onSubmit={handleRequest} className="space-y-4">
          {err && <div className="p-3 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 text-[13px] text-[#ff6b78]">{err}</div>}
          <Field label="Session Type"><input required className={inputCls} value={form.workoutType} onChange={(e) => setForm({ ...form, workoutType: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Start"><input type="time" required className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
            <Field label="End"><input type="time" required className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Confirm Booking</button></div>
        </form>
      </Modal>
    </div>
  );
}
