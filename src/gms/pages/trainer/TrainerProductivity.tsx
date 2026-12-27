import { useState } from 'react';
import { Plus, CheckCircle2, Clock, CalendarOff } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { TrainerTaskRecord } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function TrainerTasks({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, saveTrainerTask } = useGms();
  const { trainerId, branchId } = useTrainerScope();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', dueDate: todayIso(), priority: 'Medium' as TrainerTaskRecord['priority'] });
  const tasks = (db.trainerTasks ?? []).filter((t) => t.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Productivity"
          title="My Tasks"
          subtitle="Track workout updates, reassessments, follow-ups, and group session prep."
          actions={<button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Add Task</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Track workouts, reassessments, and daily coaching priorities.</div>
          <button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Add Task</button>
        </div>
      )}
      <SectionCard title="Task List">
        <div className="space-y-3">
          {tasks.map((t) => (
            <div key={t.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{t.title}</span>
                  <StatusBadge label={t.priority} tone={t.priority === 'High' ? 'red' : t.priority === 'Medium' ? 'amber' : 'grey'} />
                  <StatusBadge label={t.status} tone={t.status === 'Completed' ? 'green' : 'blue'} />
                </div>
                <div className="text-[13px] text-[#A0A0A0] mt-1">{t.description} · Due {formatDateDMY(t.dueDate)}</div>
              </div>
              {t.status !== 'Completed' && (
                <button type="button" onClick={() => saveTrainerTask({ ...t, status: 'Completed' })} className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                </button>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
      <Modal open={open} title="Create Personal Task" onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveTrainerTask({ ...form, trainerId, branchId, status: 'Pending' }); setOpen(false); setForm({ title: '', description: '', dueDate: todayIso(), priority: 'Medium' }); }} className="space-y-4">
          <Field label="Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Due Date"><input type="date" required className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
          <Field label="Priority"><select className={selectCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TrainerTaskRecord['priority'] })}><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option></select></Field>
          <Field label="Description"><textarea rows={2} className={`${inputCls} h-auto py-3`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Add Task</button></div>
        </form>
      </Modal>
    </div>
  );
}

export function TrainerSchedule({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, requestScheduleChange } = useGms();
  const { trainerId } = useTrainerScope();
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const cfg = (db.trainerSchedules ?? []).find((s) => s.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full max-w-4xl">
      {!embedded && (
        <PageHeader eyebrow="Availability" title="My Schedule" subtitle="View working hours, breaks, and request shift changes from your branch Vice Admin." />
      )}
      <SectionCard title="Current Working Hours">
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Working Days</div><div className="text-[15.5px] font-semibold text-white mt-1">{cfg?.workingDays.join(', ') ?? 'Mon – Sat'}</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93] inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Shift Hours</div><div className="text-[18px] font-bold text-white mt-1 tabular-nums">{cfg?.startHour ?? '06:00'} – {cfg?.endHour ?? '20:00'}</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Break Window</div><div className="text-[18px] font-bold text-amber-300 mt-1 tabular-nums">{cfg?.breakStart ?? '12:00'} – {cfg?.breakEnd ?? '15:00'}</div></div>
        </div>
        {cfg?.pendingChangeRequest && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[13.5px] text-amber-200">
            Pending request sent to Vice Admin: &ldquo;{cfg.pendingChangeRequest}&rdquo;
          </div>
        )}
      </SectionCard>
      <SectionCard title="Request Schedule Change">
        <form onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; requestScheduleChange(trainerId, note.trim()); setNote(''); setSent(true); window.setTimeout(() => setSent(false), 3000); }} className="space-y-4">
          <Field label="Requested Change & Reason"><textarea required rows={3} className={`${inputCls} h-auto py-3`} placeholder="e.g., Shift Tuesday evening slot to 5:00 PM – 9:00 PM" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="flex items-center gap-3">
            <button type="submit" className={btnPrimaryCls}>Send Change Request</button>
            {sent && <span className="text-[13.5px] text-emerald-400">Sent to Vice Admin!</span>}
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

export function TrainerLeaves({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, submitLeaveRequest } = useGms();
  const { trainerId, trainer, branchId } = useTrainerScope();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ startDate: todayIso(), endDate: todayIso(), reason: '' });
  const leaves = (db.trainerLeaves ?? []).filter((l) => l.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Time Off"
          title="Leave Requests"
          subtitle="Approved leave automatically blocks new session bookings during those dates."
          actions={<button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><CalendarOff className="h-4 w-4" /> Apply for Leave</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Approved leave automatically blocks new bookings during those dates.</div>
          <button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><CalendarOff className="h-4 w-4" /> Apply for Leave</button>
        </div>
      )}
      <SectionCard title="Leave History">
        {leaves.length === 0 ? (
          <div className="py-10 text-center text-[#8E8E93]">No leave requests submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {leaves.map((lv) => (
              <div key={lv.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">{formatDateDMY(lv.startDate)} → {formatDateDMY(lv.endDate)}</div>
                  <div className="text-[13.5px] text-[#A0A0A0] mt-0.5">{lv.reason}</div>
                </div>
                <StatusBadge label={lv.status} tone={lv.status === 'Approved' ? 'green' : lv.status === 'Rejected' ? 'red' : 'amber'} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>
      <Modal open={open} title="Apply for Leave" onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); submitLeaveRequest({ trainerId, trainerName: trainer?.name ?? 'Coach', branchId, ...form }); setOpen(false); setForm({ startDate: todayIso(), endDate: todayIso(), reason: '' }); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date"><input type="date" required className={inputCls} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
            <Field label="End Date"><input type="date" required className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          </div>
          <Field label="Reason"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Submit Request</button></div>
        </form>
      </Modal>
    </div>
  );
}
