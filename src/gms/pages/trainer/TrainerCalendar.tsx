import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function TrainerCalendar({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, saveTrainingSession } = useGms();
  const { trainerId, branchId, myMembers } = useTrainerScope();
  const [view, setView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    memberId: myMembers[0]?.id ?? '',
    workoutType: 'Strength Training',
    date: todayIso(),
    startTime: '10:00',
    endTime: '11:00',
    notes: '',
  });

  const sessions = useMemo(
    () => (db.trainingSessions ?? []).filter((s) => s.trainerId === trainerId).sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [db.trainingSessions, trainerId]
  );

  const today = todayIso();
  const filtered = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    return sessions.filter((s) => {
      if (view === 'daily') return s.date === today;
      if (view === 'weekly') {
        const diff = (new Date(`${s.date}T00:00:00`).getTime() - now.getTime()) / 86400000;
        return diff >= -3 && diff <= 7;
      }
      return s.date.startsWith(today.slice(0, 7));
    });
  }, [sessions, view, today]);

  const tone = (st: string) =>
    st === 'Completed' ? 'green' : st === 'In Progress' ? 'blue' : st === 'Cancelled' || st === 'Missed' ? 'red' : 'amber';

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = saveTrainingSession({
      trainerId,
      memberId: form.memberId,
      branchId,
      workoutType: form.workoutType,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      durationMin: 60,
      status: 'Scheduled',
      exercisesCompleted: [],
      notes: form.notes,
    });
    if (!res.ok) {
      setError(res.error ?? 'Conflict detected.');
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Scheduling"
          title="Workout Calendar"
          subtitle="Double-booking and scheduling during approved leave are blocked automatically."
          actions={<button type="button" onClick={() => { setError(null); setModalOpen(true); }} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Schedule Session</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl<'daily' | 'weekly' | 'monthly'>
            layoutId="cal-view"
            value={view}
            onChange={setView}
            options={[{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }]}
          />
          <button type="button" onClick={() => { setError(null); setModalOpen(true); }} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Schedule Session</button>
        </div>
      )}

      {!embedded && (
        <SegmentedControl<'daily' | 'weekly' | 'monthly'>
          layoutId="cal-view"
          value={view}
          onChange={setView}
          options={[{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }]}
        />
      )}

      <SectionCard title={`${view.charAt(0).toUpperCase() + view.slice(1)} Schedule`}>
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-[#8E8E93]">No sessions in this view.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => (
              <div key={s.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">{s.workoutType} — {myMembers.find((m) => m.id === s.memberId)?.fullName ?? s.memberId}</div>
                  <div className="text-[13px] text-[#A0A0A0]">{formatDateDMY(s.date)} · {s.startTime}–{s.endTime} · {s.notes}</div>
                </div>
                <StatusBadge label={s.status} tone={tone(s.status)} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <Modal open={modalOpen} title="Schedule Training Session" onClose={() => setModalOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleSchedule} className="space-y-4">
          {error && <div className="p-3 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 text-[13.5px] text-[#ff6b78]">{error}</div>}
          <Field label="Member"><select className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>{myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</select></Field>
          <Field label="Workout Type"><input required className={inputCls} value={form.workoutType} onChange={(e) => setForm({ ...form, workoutType: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Start"><input type="time" required className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
            <Field label="End"><input type="time" required className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Book Slot</button></div>
        </form>
      </Modal>
    </div>
  );
}
