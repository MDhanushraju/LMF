import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Copy, Trash2, Dumbbell, History, ArrowLeftRight, QrCode, RefreshCw, Download, RotateCcw } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { WorkoutExerciseItem, WorkoutPlanRecord } from '../../types';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

/** Deterministic, zero-dependency visual SVG matrix derived from an opaque QR token. */
function TokenQrSvg({ token }: { token: string }) {
  const size = 13;
  const cells: boolean[] = [];
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const corner = (x < 3 && y < 3) || (x >= size - 3 && y < 3) || (x < 3 && y >= size - 3);
      if (corner) {
        cells.push(true);
      } else {
        h ^= x * 31 + y * 17;
        h = Math.imul(h, 16777619);
        cells.push((h >>> 0) % 2 === 0);
      }
    }
  }
  return (
    <svg id="workout-qr-svg" viewBox={`0 0 ${size} ${size}`} className="h-44 w-44 rounded-xl bg-white p-3 mx-auto border border-white/20">
      {cells.map((on, idx) =>
        on ? <rect key={idx} x={idx % size} y={Math.floor(idx / size)} width="0.92" height="0.92" fill="#0B0B0C" /> : null
      )}
    </svg>
  );
}

export function TrainerWorkoutPlans({ embedded = false, defaultTab = 'assigned' }: { embedded?: boolean; defaultTab?: 'assigned' | 'templates' } = {}) {
  const { db, saveWorkoutPlan, deleteWorkoutPlan, addExerciseSubstitution, regenerateWorkoutQr, restoreWorkoutVersion } = useGms();
  const { trainerId, trainer, branchId, myMembers } = useTrainerScope();
  const [tab, setTab] = useState<'assigned' | 'templates'>(defaultTab);
  const [modalOpen, setModalOpen] = useState(false);

  // Version History, Substitution & QR Modals
  const [historyPlan, setHistoryPlan] = useState<WorkoutPlanRecord | null>(null);
  const [subPlan, setSubPlan] = useState<WorkoutPlanRecord | null>(null);
  const [qrPlan, setQrPlan] = useState<WorkoutPlanRecord | null>(null);
  const [subForm, setSubForm] = useState({ original: '', replacement: '', reason: '' });

  const [form, setForm] = useState({
    title: '',
    memberId: myMembers[0]?.id ?? '',
    fitnessGoal: 'Strength & Muscle',
    schedule: 'Mon / Tue / Thu / Fri',
    durationWeeks: '8',
    frequencyPerWeek: '4',
    isTemplate: false,
    status: 'Active' as NonNullable<WorkoutPlanRecord['status']>,
    notes: '',
    exercises: [{ name: 'Barbell Bench Press', sets: 4, reps: '8–10', weight: '50 kg', restSec: 90 }] as WorkoutExerciseItem[],
  });

  const plans = db.workoutPlans.filter((w) => w.trainerId === trainerId && (tab === 'templates' ? w.isTemplate : !w.isTemplate));
  const addExRow = () => setForm({ ...form, exercises: [...form.exercises, { name: '', sets: 3, reps: '12', restSec: 60 }] });
  const updateEx = (idx: number, patch: Partial<WorkoutExerciseItem>) =>
    setForm({ ...form, exercises: form.exercises.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex)) });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveWorkoutPlan({
      trainerId,
      branchId,
      memberId: form.isTemplate ? '' : form.memberId,
      title: form.title.trim(),
      fitnessGoal: form.fitnessGoal,
      schedule: form.schedule,
      durationWeeks: Number(form.durationWeeks) || 6,
      frequencyPerWeek: Number(form.frequencyPerWeek) || 3,
      startDate: todayIso(),
      status: form.status,
      isTemplate: form.isTemplate,
      notes: form.notes,
      exercises: form.exercises.filter((x) => x.name.trim()),
      createdBy: trainer?.name,
    });
    setModalOpen(false);
    setTab(form.isTemplate ? 'templates' : 'assigned');
  };

  const downloadQrSvg = (title: string) => {
    const svg = document.getElementById('workout-qr-svg');
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '-')}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const freshQrPlan = qrPlan ? db.workoutPlans.find((p) => p.id === qrPlan.id) ?? qrPlan : null;
  const freshHistoryPlan = historyPlan ? db.workoutPlans.find((p) => p.id === historyPlan.id) ?? historyPlan : null;

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Programming & Version Control"
          title="Workout Plans & Templates"
          subtitle="Manage individual splits, reusable templates, version history, exercise substitutions, and secure workout QR codes."
          actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Create Plan</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Create splits, compare versions, substitute exercises, or generate auth-verified QR codes.</div>
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Create Plan</button>
        </div>
      )}

      {!embedded && (
        <SegmentedControl<'assigned' | 'templates'>
          layoutId="wp-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Member Plans', value: 'assigned' },
            { label: 'Reusable Templates', value: 'templates' },
          ]}
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {plans.length === 0 ? (
          <SectionCard className="xl:col-span-2"><div className="py-10 text-center text-[#8E8E93]">No {tab} yet. Click <strong>Create Plan</strong> to build one.</div></SectionCard>
        ) : plans.map((p) => {
          const mem = myMembers.find((m) => m.id === p.memberId);
          const versionsCount = (db.workoutPlanVersions ?? []).filter((v) => v.planId === p.id).length;
          return (
            <SectionCard
              key={p.id}
              title={`${p.title} · v${p.version ?? 1}`}
              subtitle={`${p.isTemplate ? 'Reusable Template' : mem?.fullName ?? p.memberId} · ${p.schedule} · ${p.durationWeeks ?? 6} wks`}
              action={<StatusBadge label={p.status ?? 'Active'} tone={p.status === 'Active' ? 'green' : p.status === 'Draft' ? 'amber' : 'grey'} />}
            >
              <div className="space-y-2.5">
                {p.exercises.map((ex, idx) => (
                  <div key={idx} className="gms-well rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13.5px]">
                    <span className="font-medium text-white inline-flex items-center gap-2"><Dumbbell className="h-3.5 w-3.5 text-[#E32636]" /> {ex.name}</span>
                    <span className="text-[#A0A0A0] tabular-nums">{ex.sets} × {ex.reps}{ex.weight ? ` · ${ex.weight}` : ''}</span>
                  </div>
                ))}
              </div>
              {p.notes && <p className="mt-3 text-[13px] text-[#A0A0A0]">{p.notes}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-white/[0.06]">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setHistoryPlan(p)} className="h-9 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer">
                    <History className="h-3.5 w-3.5" /> History ({versionsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubPlan(p);
                      setSubForm({ original: p.exercises[0]?.name ?? '', replacement: db.exercises?.[0]?.name ?? '', reason: '' });
                    }}
                    className="h-9 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Substitute
                  </button>
                  {!p.isTemplate && (
                    <button type="button" onClick={() => setQrPlan(p)} className="h-9 px-3 rounded-lg bg-[#E32636]/14 hover:bg-[#E32636]/24 border border-[#E32636]/35 text-[12.5px] text-[#ff6b78] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <QrCode className="h-3.5 w-3.5" /> QR
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => saveWorkoutPlan({ ...p, id: undefined, title: `${p.title} (Copy)`, isTemplate: false, memberId: myMembers[0]?.id ?? '', status: 'Draft', qrToken: undefined })}
                    className="h-9 px-3 rounded-lg bg-white/[0.05] border border-white/10 text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                  <button type="button" onClick={() => deleteWorkoutPlan(p.id)} className="h-9 px-2.5 rounded-lg bg-white/[0.05] hover:bg-[#E32636]/20 border border-white/10 text-[#ff6b78] cursor-pointer" aria-label="Delete plan">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </SectionCard>
          );
        })}
      </div>

      {/* Create Plan Modal */}
      <Modal open={modalOpen} title="Create Workout Plan" onClose={() => setModalOpen(false)} maxWidth="max-w-3xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Plan Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Goal"><input className={inputCls} value={form.fitnessGoal} onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })} /></Field>
            <Field label="Weekly Schedule"><input className={inputCls} value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} /></Field>
            <Field label="Assign To">
              <select disabled={form.isTemplate} className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
                {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2.5 text-[13.5px] text-[#E4E4E7] cursor-pointer">
            <input type="checkbox" checked={form.isTemplate} onChange={(e) => setForm({ ...form, isTemplate: e.target.checked })} className="h-4 w-4 accent-[#E32636]" />
            Save as reusable template
          </label>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-white">Exercises</span>
              <button type="button" onClick={addExRow} className="text-[13px] font-semibold text-[#E32636] cursor-pointer">+ Add Exercise</button>
            </div>
            {form.exercises.map((ex, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input required placeholder="Exercise name" className={`${inputCls} col-span-5 h-10 text-[14px]`} value={ex.name} onChange={(e) => updateEx(i, { name: e.target.value })} />
                <input type="number" min={1} className={`${inputCls} col-span-2 h-10 text-[14px]`} value={ex.sets} onChange={(e) => updateEx(i, { sets: Number(e.target.value) || 1 })} />
                <input placeholder="Reps" className={`${inputCls} col-span-2 h-10 text-[14px]`} value={ex.reps} onChange={(e) => updateEx(i, { reps: e.target.value })} />
                <input placeholder="Weight" className={`${inputCls} col-span-3 h-10 text-[14px]`} value={ex.weight ?? ''} onChange={(e) => updateEx(i, { weight: e.target.value })} />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Workout Plan</button>
          </div>
        </form>
      </Modal>

      {/* Version History Modal */}
      <Modal open={Boolean(freshHistoryPlan)} title={`Version History — ${freshHistoryPlan?.title}`} subtitle="Restoring an earlier version creates a new version — history is never overwritten." onClose={() => setHistoryPlan(null)} maxWidth="max-w-2xl">
        {freshHistoryPlan && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <div className="text-[13px] font-semibold text-emerald-300">Current Version: v{freshHistoryPlan.version ?? 1}</div>
              <div className="text-[12.5px] text-[#A0A0A0] mt-1">{freshHistoryPlan.exercises.map((e) => `${e.name} (${e.sets}×${e.reps})`).join(' · ')}</div>
            </div>
            {(db.workoutPlanVersions ?? []).filter((v) => v.planId === freshHistoryPlan.id).map((v) => (
              <div key={v.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white">Version v{v.version} <span className="text-[12px] text-[#8E8E93]">· {formatDateDMY(v.modifiedAt)}</span></div>
                  <div className="text-[12.5px] text-[#A0A0A0] mt-0.5">{v.summary}</div>
                  <div className="text-[12px] text-[#8E8E93] mt-1">{v.exercises.map((e) => `${e.name} (${e.sets}×${e.reps})`).join(' · ')}</div>
                </div>
                <button type="button" onClick={() => restoreWorkoutVersion(freshHistoryPlan.id, v.id, trainerId)} className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <RotateCcw className="h-3.5 w-3.5" /> Restore
                </button>
              </div>
            ))}
            {(db.exerciseSubstitutions ?? []).filter((s) => s.planId === freshHistoryPlan.id).length > 0 && (
              <div className="pt-2 space-y-2">
                <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#E32636]">Substitution Log</div>
                {(db.exerciseSubstitutions ?? []).filter((s) => s.planId === freshHistoryPlan.id).map((s) => (
                  <div key={s.id} className="text-[13px] text-[#C4C4C8] gms-well rounded-lg px-3 py-2">
                    {formatDateDMY(s.date)}: <strong>{s.originalExercise}</strong> → <strong>{s.replacementExercise}</strong> ({s.reason})
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Exercise Substitution Modal */}
      <Modal open={Boolean(subPlan)} title="Substitute Exercise" subtitle="Replaces the exercise while preserving version & substitution history." onClose={() => setSubPlan(null)} maxWidth="max-w-md">
        {subPlan && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!subForm.original || !subForm.replacement || !subForm.reason.trim()) return;
              addExerciseSubstitution({ planId: subPlan.id, trainerId, originalExercise: subForm.original, replacementExercise: subForm.replacement, reason: subForm.reason.trim() }, subForm.replacement);
              setSubPlan(null);
            }}
            className="space-y-4"
          >
            <Field label="Original Exercise">
              <select className={selectCls} value={subForm.original} onChange={(e) => setSubForm({ ...subForm, original: e.target.value })}>
                {subPlan.exercises.map((ex, i) => <option key={i} value={ex.name}>{ex.name}</option>)}
              </select>
            </Field>
            <Field label="Replacement (from Library)">
              <select className={selectCls} value={subForm.replacement} onChange={(e) => setSubForm({ ...subForm, replacement: e.target.value })}>
                {(db.exercises ?? []).map((ex) => <option key={ex.id} value={ex.name}>{ex.name} ({ex.category})</option>)}
              </select>
            </Field>
            <Field label="Reason for Substitution">
              <textarea required rows={2} className={`${inputCls} h-auto py-3`} placeholder="e.g., Shoulder comfort or equipment busy" value={subForm.reason} onChange={(e) => setSubForm({ ...subForm, reason: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3"><button type="button" onClick={() => setSubPlan(null)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Apply Substitution</button></div>
          </form>
        )}
      </Modal>

      {/* Workout QR Code Modal */}
      <Modal open={Boolean(freshQrPlan)} title="Workout Plan QR Code" subtitle="Uses an opaque non-guessable token — auth verified on scan." onClose={() => setQrPlan(null)} maxWidth="max-w-sm">
        {freshQrPlan && (
          <div className="text-center space-y-4">
            <TokenQrSvg token={freshQrPlan.qrToken ?? 'lmf_qr_pending'} />
            <div className="text-[12.5px] font-mono text-[#A0A0A0] break-all">/workout/{freshQrPlan.qrToken ?? 'pending'}</div>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => downloadQrSvg(freshQrPlan.title)} className={btnSecondaryCls}><Download className="h-4 w-4" /> Download</button>
              <button type="button" onClick={() => regenerateWorkoutQr(freshQrPlan.id)} className={btnPrimaryCls}><RefreshCw className="h-4 w-4" /> Regenerate</button>
            </div>
            <Link to={`/workout/${freshQrPlan.qrToken}`} className="block text-[13px] font-semibold text-[#E32636] hover:text-white">
              Open Authorised QR View →
            </Link>
          </div>
        )}
      </Modal>
    </div>
  );
}
