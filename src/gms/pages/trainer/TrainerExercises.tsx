import { useMemo, useState } from 'react';
import { Plus, Search, ShieldAlert } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { ExerciseRecord } from '../../types';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

const CATEGORIES: ExerciseRecord['category'][] = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Abs', 'Cardio', 'Full Body', 'Functional Training', 'Mobility and Stretching',
];

export function TrainerExercises({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, addExercise } = useGms();
  const { trainerId } = useTrainerScope();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '', category: 'Chest' as ExerciseRecord['category'], targetMuscles: '', secondaryMuscles: '',
    equipment: 'Dumbbells', difficulty: 'Beginner' as ExerciseRecord['difficulty'],
    instructions: '', commonMistakes: '', safetyNotes: '',
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (db.exercises ?? []).filter((e) => {
      if (catFilter !== 'ALL' && e.category !== catFilter) return false;
      if (diffFilter !== 'ALL' && e.difficulty !== diffFilter) return false;
      if (q && !`${e.name} ${e.targetMuscles} ${e.equipment} ${e.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.exercises, search, catFilter, diffFilter]);

  return (
    <div className="space-y-6 w-full">
      {!embedded ? (
        <PageHeader
          eyebrow="Movement Database"
          title="Exercise Library"
          subtitle="Browse central strength & conditioning cues or add personal custom exercises."
          actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Custom Exercise</button>}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[14px] text-[#A0A0A0]">Search across 11 movement categories or add permitted custom exercises.</div>
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Custom Exercise</button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exercise, muscle, or equipment..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={selectCompactCls}>
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)} className={selectCompactCls}>
          <option value="ALL">All Levels</option>
          <option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {rows.map((ex) => (
          <div key={ex.id} className="gms-card rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#E32636]">{ex.category}</div>
                <h3 className="text-[17px] font-semibold text-white mt-0.5">{ex.name}</h3>
              </div>
              <StatusBadge label={ex.difficulty} tone={ex.difficulty === 'Beginner' ? 'green' : ex.difficulty === 'Intermediate' ? 'amber' : 'red'} />
            </div>
            <div className="text-[12.5px] text-[#A0A0A0]">
              <strong className="text-white">Primary:</strong> {ex.targetMuscles} · <strong className="text-white">Gear:</strong> {ex.equipment}
            </div>
            <p className="text-[13.5px] text-[#D4D4D8] leading-relaxed">{ex.instructions}</p>
            <div className="p-3 rounded-xl gms-well text-[12px] text-[#A0A0A0] space-y-1">
              <div><strong className="text-amber-300">Avoid:</strong> {ex.commonMistakes}</div>
              <div className="flex items-start gap-1.5"><ShieldAlert className="h-3.5 w-3.5 text-[#E32636] shrink-0 mt-0.5" /> <span>{ex.safetyNotes}</span></div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title="Add Personal Custom Exercise" onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); addExercise({ ...form, isCustom: true, createdByTrainerId: trainerId }); setModalOpen(false); }} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Exercise Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category"><select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExerciseRecord['category'] })}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
            <Field label="Target Muscles"><input required className={inputCls} value={form.targetMuscles} onChange={(e) => setForm({ ...form, targetMuscles: e.target.value })} /></Field>
            <Field label="Equipment"><input required className={inputCls} value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} /></Field>
          </div>
          <Field label="Difficulty"><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as ExerciseRecord['difficulty'] })}><option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option></select></Field>
          <Field label="Instructions"><textarea required rows={2} className={`${inputCls} h-auto py-3`} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Common Mistakes"><input className={inputCls} value={form.commonMistakes} onChange={(e) => setForm({ ...form, commonMistakes: e.target.value })} /></Field>
            <Field label="Safety Notes"><input className={inputCls} value={form.safetyNotes} onChange={(e) => setForm({ ...form, safetyNotes: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Add Exercise</button></div>
        </form>
      </Modal>
    </div>
  );
}
