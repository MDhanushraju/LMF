import { useMemo, useState } from 'react';
import { Plus, Info } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

export function TrainerAssessments() {
  const { db, addFitnessAssessment } = useGms();
  const { trainerId, branchId, myMembers } = useTrainerScope();
  const [selectedId, setSelectedId] = useState(myMembers[0]?.id ?? '');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    memberId: myMembers[0]?.id ?? '',
    heightCm: '175',
    weightKg: '74',
    experience: 'Intermediate' as 'Beginner' | 'Intermediate' | 'Advanced',
    activityLevel: 'Moderate' as 'Sedentary' | 'Light' | 'Moderate' | 'Very Active',
    chest: '100', waist: '82', hips: '95', leftArm: '34', rightArm: '34.5', leftThigh: '56', rightThigh: '56.5',
    notes: '',
  });

  const memberHistory = useMemo(
    () => (db.fitnessAssessments ?? []).filter((a) => a.memberId === selectedId).sort((a, b) => b.date.localeCompare(a.date)),
    [db.fitnessAssessments, selectedId]
  );

  const latest = memberHistory[0];
  const prev = memberHistory[1];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const mem = myMembers.find((m) => m.id === form.memberId);
    if (!mem) return;
    addFitnessAssessment({
      trainerId,
      memberId: mem.id,
      branchId,
      date: todayIso(),
      heightCm: Number(form.heightCm) || 170,
      weightKg: Number(form.weightKg) || mem.weightKg,
      fitnessGoal: mem.fitnessGoal,
      experience: form.experience,
      activityLevel: form.activityLevel,
      measurements: {
        chest: Number(form.chest) || 0, waist: Number(form.waist) || 0, hips: Number(form.hips) || 0,
        leftArm: Number(form.leftArm) || 0, rightArm: Number(form.rightArm) || 0,
        leftThigh: Number(form.leftThigh) || 0, rightThigh: Number(form.rightThigh) || 0,
      },
      notes: form.notes.trim(),
    });
    setSelectedId(mem.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Intake & Periodic Check-ins"
        title="Fitness Assessments"
        subtitle="Record body measurements and compare previous vs current progress for assigned members."
        actions={
          <>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={selectCompactCls}>
              {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
            </select>
            <button type="button" onClick={() => { setForm({ ...form, memberId: selectedId }); setModalOpen(true); }} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> New Assessment
            </button>
          </>
        }
      />

      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
        <Info className="h-4 w-4 text-[#E32636] shrink-0" />
        Body measurements and fitness assessments are coaching indicators only — not medical diagnoses.
      </div>

      {latest ? (
        <SectionCard title="Latest vs Previous Comparison" subtitle={`Latest: ${formatDateDMY(latest.date)}${prev ? ` · Previous: ${formatDateDMY(prev.date)}` : ''}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {([
              ['Weight (kg)', latest.weightKg, prev?.weightKg],
              ['Height (cm)', latest.heightCm, prev?.heightCm],
              ['Chest (cm)', latest.measurements.chest, prev?.measurements.chest],
              ['Waist (cm)', latest.measurements.waist, prev?.measurements.waist],
              ['Hips (cm)', latest.measurements.hips, prev?.measurements.hips],
              ['Left Arm (cm)', latest.measurements.leftArm, prev?.measurements.leftArm],
              ['Right Arm (cm)', latest.measurements.rightArm, prev?.measurements.rightArm],
              ['Thigh (cm)', latest.measurements.rightThigh, prev?.measurements.rightThigh],
            ] as [string, number, number | undefined][]).map(([label, cur, old]) => {
              const delta = old !== undefined ? Number((cur - old).toFixed(1)) : null;
              return (
                <div key={label} className="gms-well rounded-xl p-4">
                  <div className="text-[12px] text-[#8E8E93]">{label}</div>
                  <div className="text-[22px] font-bold text-white tabular-nums mt-1">{cur}</div>
                  {delta !== null && (
                    <div className={`text-[12px] font-semibold mt-0.5 tabular-nums ${delta === 0 ? 'text-[#8E8E93]' : 'text-emerald-400'}`}>
                      {delta > 0 ? `+${delta}` : delta} vs prev
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {latest.notes && <p className="mt-4 text-[14px] text-[#C4C4C8]">{latest.notes}</p>}
        </SectionCard>
      ) : (
        <SectionCard><div className="py-10 text-center text-[#8E8E93]">No assessments recorded for this member yet. Click <strong>New Assessment</strong> to add one.</div></SectionCard>
      )}

      <Modal open={modalOpen} title="Record Fitness Assessment" onClose={() => setModalOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Member"><select className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>{myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</select></Field>
            <Field label="Height (cm)"><input type="number" required className={inputCls} value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} /></Field>
            <Field label="Weight (kg)"><input type="number" step="0.1" required className={inputCls} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['chest', 'waist', 'hips', 'leftArm', 'rightArm', 'leftThigh', 'rightThigh'] as const).map((k) => (
              <Field key={k} label={`${k} (cm)`}><input type="number" step="0.1" className={inputCls} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></Field>
            ))}
          </div>
          <Field label="Assessment Notes"><textarea rows={2} className={`${inputCls} h-auto py-3`} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Assessment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
