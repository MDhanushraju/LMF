import { useState } from 'react';
import { Plus, CheckCircle2, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function TrainerFollowUps({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, saveFollowUp, updateAlertThresholds } = useGms();
  const { trainerId, branchId, myMembers } = useTrainerScope();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ memberId: myMembers[0]?.id ?? '', reason: 'Attendance check-in', note: '', dueDate: todayIso() });

  const thresholds = db.alertThresholds ?? { noAttendanceDays: 3, assessmentStaleDays: 30, ptLowRemaining: 3 };
  const today = todayIso();
  const nowMs = new Date(`${today}T00:00:00`).getTime();

  // Dynamic Member Attention Alerts using configurable thresholds
  const attentionAlerts = myMembers.flatMap((m) => {
    const list: { id: string; member: string; reason: string; tone: 'amber' | 'red' }[] = [];
    const daysMissed = Math.floor((nowMs - new Date(`${m.lastVisitDate}T00:00:00`).getTime()) / 86400000);
    if (daysMissed >= thresholds.noAttendanceDays) {
      list.push({ id: `miss-${m.id}`, member: m.fullName, reason: `No attendance for ${daysMissed} days (threshold: ${thresholds.noAttendanceDays}d)`, tone: 'amber' });
    }
    const pkg = (db.trainingPackages ?? []).find((p) => p.memberId === m.id && p.status !== 'Completed');
    if (pkg && pkg.purchasedSessions - pkg.completedSessions <= thresholds.ptLowRemaining) {
      list.push({ id: `pt-${m.id}`, member: m.fullName, reason: `Only ${pkg.purchasedSessions - pkg.completedSessions} PT sessions remaining`, tone: 'red' });
    }
    const latestAsm = (db.fitnessAssessments ?? []).filter((a) => a.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!latestAsm || Math.floor((nowMs - new Date(`${latestAsm.date}T00:00:00`).getTime()) / 86400000) >= thresholds.assessmentStaleDays) {
      list.push({ id: `asm-${m.id}`, member: m.fullName, reason: `Fitness assessment overdue (${thresholds.assessmentStaleDays}d threshold)`, tone: 'amber' });
    }
    return list;
  });

  const followUps = (db.followUps ?? []).filter((f) => f.trainerId === trainerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Member Attention & Retention"
          title="Follow-ups & Alerts"
          subtitle="Configurable alert thresholds surface members who need check-ins — never auto-classifying members as inactive."
          actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Schedule Follow-up</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Configurable attention thresholds and follow-up queue — never auto-classifying members as inactive.</div>
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Schedule Follow-up</button>
        </div>
      )}

      <SectionCard title="Configurable Alert Thresholds" action={<SlidersHorizontal className="h-4 w-4 text-[#E32636]" />}>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="No Attendance (days)">
            <input type="number" min={1} className={inputCls} value={thresholds.noAttendanceDays} onChange={(e) => updateAlertThresholds({ noAttendanceDays: Math.max(1, Number(e.target.value) || 3) })} />
          </Field>
          <Field label="Assessment Overdue (days)">
            <input type="number" min={7} className={inputCls} value={thresholds.assessmentStaleDays} onChange={(e) => updateAlertThresholds({ assessmentStaleDays: Math.max(7, Number(e.target.value) || 30) })} />
          </Field>
          <Field label="Low PT Remaining (sessions)">
            <input type="number" min={1} className={inputCls} value={thresholds.ptLowRemaining} onChange={(e) => updateAlertThresholds({ ptLowRemaining: Math.max(1, Number(e.target.value) || 3) })} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title={`Smart Attention Alerts (${attentionAlerts.length})`}>
        {attentionAlerts.length === 0 ? (
          <div className="py-6 text-center text-[#8E8E93]">No attention alerts triggered at current thresholds.</div>
        ) : (
          <div className="space-y-2.5">
            {attentionAlerts.map((a) => (
              <div key={a.id} className="gms-well rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className={`h-4.5 w-4.5 shrink-0 ${a.tone === 'red' ? 'text-[#E32636]' : 'text-amber-400'}`} />
                  <div>
                    <div className="font-semibold text-white text-[14px]">{a.member}</div>
                    <div className="text-[12.5px] text-[#A0A0A0]">{a.reason}</div>
                  </div>
                </div>
                <StatusBadge label={a.tone === 'red' ? 'Priority' : 'Check-in'} tone={a.tone} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Follow-up Queue">
        {followUps.length === 0 ? (
          <div className="py-8 text-center text-[#8E8E93]">No follow-ups scheduled.</div>
        ) : (
          <div className="space-y-3">
            {followUps.map((f) => {
              const mem = myMembers.find((m) => m.id === f.memberId);
              return (
                <div key={f.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{mem?.fullName ?? f.memberId}</span>
                      <StatusBadge label={f.status} tone={f.status === 'Completed' ? 'green' : 'amber'} />
                    </div>
                    <div className="text-[13.5px] text-[#D4D4D8] mt-1">{f.reason} — {f.note}</div>
                    <div className="text-[12px] text-[#8E8E93] mt-0.5">Due {formatDateDMY(f.dueDate)}</div>
                  </div>
                  {f.status !== 'Completed' && (
                    <button type="button" onClick={() => saveFollowUp({ ...f, status: 'Completed' })} className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <Modal open={modalOpen} title="Schedule Member Follow-up" onClose={() => setModalOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveFollowUp({ ...form, trainerId, branchId, status: 'Pending' }); setModalOpen(false); }} className="space-y-4">
          <Field label="Member"><select className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>{myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</select></Field>
          <Field label="Reason"><input required className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
          <Field label="Due Date"><input type="date" required className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
          <Field label="Note"><textarea rows={3} required className={`${inputCls} h-auto py-3`} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
