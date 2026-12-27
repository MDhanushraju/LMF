import { useEffect, useMemo, useState } from 'react';
import { Dumbbell, History, BookOpen, Bookmark, Play, CheckCircle2, Timer, Search } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCompactCls } from '../../components/UiPrimitives';

type WorkoutTab = 'current' | 'history' | 'library' | 'saved';

export function MemberWorkouts() {
  const { db, saveSelfGuidedWorkout, toggleSavedExercise } = useGms();
  const { memberId, trainer, activeWorkout, mySelfWorkouts, mySessions, savedExerciseIds } = useMemberScope();
  const [tab, setTab] = useState<WorkoutTab>('current');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');

  // Focused Guided Workout Modal
  const [sessionOpen, setSessionOpen] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [actualWeights, setActualWeights] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState('');
  const [restSec, setRestSec] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (restSec <= 0) return;
    const t = window.setTimeout(() => setRestSec((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [restSec]);

  const exercises = db.exercises ?? [];
  const categories = useMemo(() => Array.from(new Set(exercises.map((e) => e.category))), [exercises]);
  const filteredEx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((e) => {
      if (catFilter !== 'ALL' && e.category !== catFilter) return false;
      if (q && !`${e.name} ${e.targetMuscles} ${e.equipment}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exercises, search, catFilter]);

  const savedExercises = exercises.filter((e) => savedExerciseIds.includes(e.id));

  const finishWorkout = () => {
    if (!activeWorkout) return;
    const completed = activeWorkout.exercises
      .filter((_, idx) => checked[idx])
      .map((ex, idx) => ({
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        weightKg: Number(actualWeights[idx]) || undefined,
      }));
    saveSelfGuidedWorkout({
      memberId,
      workoutPlanId: activeWorkout.id,
      title: activeWorkout.title,
      date: todayIso(),
      durationMin: 45,
      type: 'Self-Guided',
      exercisesCompleted: completed,
      feedback: feedback.trim() || undefined,
    });
    setSessionOpen(false);
    setChecked({});
    setFeedback('');
    setRestSec(0);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
    setTab('history');
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Personal Training Workspace"
        title="My Workouts"
        subtitle="View your trainer-assigned plan, track self-guided workouts, browse exercise guides, and bookmark movements. Assigned plans are read-only."
        actions={
          activeWorkout ? (
            <button type="button" onClick={() => setSessionOpen(true)} className={btnPrimaryCls}><Play className="h-4 w-4" /> Start Workout</button>
          ) : undefined
        }
      />

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-[13.5px] text-emerald-300">
          Self-guided workout saved to Workout History! (Trainer-supervised sessions remain controlled by your coach.)
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<WorkoutTab>
          layoutId="member-workouts-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Current Workout', value: 'current', icon: <Dumbbell className="h-4 w-4" /> },
            { label: 'Workout History', value: 'history', icon: <History className="h-4 w-4" /> },
            { label: 'Exercise Library', value: 'library', icon: <BookOpen className="h-4 w-4" /> },
            { label: `Saved (${savedExercises.length})`, value: 'saved', icon: <Bookmark className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'current' && (
        !activeWorkout ? (
          <SectionCard><div className="py-12 text-center text-[#8E8E93]">No active workout plan assigned by your trainer yet.</div></SectionCard>
        ) : (
          <SectionCard
            title={`${activeWorkout.title} · v${activeWorkout.version ?? 1}`}
            subtitle={`Goal: ${activeWorkout.fitnessGoal} · Trainer: ${trainer?.name ?? 'Assigned Coach'} · ${activeWorkout.schedule}`}
            action={<StatusBadge label="Read-Only Plan" tone="blue" />}
          >
            <div className="space-y-3">
              {activeWorkout.exercises.map((ex, idx) => (
                <div key={idx} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white text-[15.5px]">{idx + 1}. {ex.name}</div>
                    <div className="text-[12.5px] text-[#8E8E93]">Rest: {ex.restSec ?? 60}s{ex.notes ? ` · ${ex.notes}` : ''}</div>
                  </div>
                  <div className="text-[14px] font-semibold text-emerald-300 tabular-nums">
                    {ex.sets} sets × {ex.reps}{ex.weight ? ` · ${ex.weight}` : ''}
                  </div>
                </div>
              ))}
              {activeWorkout.notes && <p className="text-[13.5px] text-[#A0A0A0] pt-2">{activeWorkout.notes}</p>}
            </div>
          </SectionCard>
        )
      )}

      {tab === 'history' && (
        <div className="space-y-5">
          <SectionCard title="Self-Guided Workouts" subtitle="Logged directly by you">
            {mySelfWorkouts.length === 0 ? (
              <div className="py-6 text-center text-[#8E8E93]">No self-guided workouts logged yet.</div>
            ) : (
              <div className="space-y-3">
                {mySelfWorkouts.map((w) => (
                  <div key={w.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">{w.title}</div>
                      <div className="text-[12.5px] text-[#8E8E93]">{formatDateDMY(w.date)} · {w.durationMin} min · {w.exercisesCompleted.length} exercises done</div>
                      {w.feedback && <div className="text-[13px] text-[#C4C4C8] mt-1">&ldquo;{w.feedback}&rdquo;</div>}
                    </div>
                    <StatusBadge label={w.type} tone="green" />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Trainer-Supervised Sessions" subtitle="Verified by your assigned trainer">
            {mySessions.filter((s) => s.status === 'Completed').length === 0 ? (
              <div className="py-6 text-center text-[#8E8E93]">No completed trainer-supervised sessions yet.</div>
            ) : (
              <div className="space-y-3">
                {mySessions.filter((s) => s.status === 'Completed').map((s) => (
                  <div key={s.id} className="gms-well rounded-xl p-4 flex justify-between items-center gap-3">
                    <div>
                      <div className="font-semibold text-white">{s.workoutType}</div>
                      <div className="text-[12.5px] text-[#8E8E93]">{formatDateDMY(s.date)} · {s.durationMin} min · {s.notes}</div>
                    </div>
                    <StatusBadge label="Trainer-Supervised" tone="blue" />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {(tab === 'library' || tab === 'saved') && (
        <div className="space-y-4">
          {tab === 'library' && (
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exercise or muscle..." className={`${inputCls} h-10 pl-10 text-[14px]`} />
              </div>
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={selectCompactCls}>
                <option value="ALL">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(tab === 'saved' ? savedExercises : filteredEx).length === 0 ? (
              <div className="gms-card rounded-2xl p-10 text-center text-[#8E8E93] md:col-span-3">No exercises found.</div>
            ) : (tab === 'saved' ? savedExercises : filteredEx).map((ex) => {
              const saved = savedExerciseIds.includes(ex.id);
              return (
                <div key={ex.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E32636]">{ex.category}</div>
                        <h3 className="text-[16.5px] font-semibold text-white mt-0.5">{ex.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSavedExercise(memberId, ex.id)}
                        aria-label="Bookmark exercise"
                        className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${saved ? 'bg-[#E32636]/20 border-[#E32636] text-[#E32636]' : 'bg-white/[0.04] border-white/10 text-[#8E8E93]'}`}
                      >
                        <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <p className="text-[12.5px] text-[#A0A0A0] mt-2">{ex.targetMuscles} · {ex.equipment}</p>
                    <p className="text-[13px] text-[#D4D4D8] mt-1.5 leading-relaxed">{ex.instructions}</p>
                  </div>
                  <StatusBadge label={ex.difficulty} tone={ex.difficulty === 'Beginner' ? 'green' : ex.difficulty === 'Intermediate' ? 'amber' : 'red'} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Focused Self-Guided Workout Modal */}
      <Modal open={sessionOpen} title={activeWorkout?.title ?? 'Guided Workout'} subtitle="Logs as Self-Guided — does not overwrite trainer-supervised attendance." onClose={() => setSessionOpen(false)} maxWidth="max-w-2xl">
        {activeWorkout && (
          <div className="space-y-4">
            <div className="gms-well rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-[14px] text-white font-semibold"><Timer className="h-4 w-4 text-[#E32636]" /> Rest Timer: {restSec > 0 ? `${restSec}s` : 'Ready'}</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setRestSec(60)} className="h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[12px] text-white cursor-pointer">60s</button>
                <button type="button" onClick={() => setRestSec(90)} className="h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[12px] text-white cursor-pointer">90s</button>
                <button type="button" onClick={() => setRestSec(0)} className="h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[12px] text-[#A0A0A0] cursor-pointer">Reset</button>
              </div>
            </div>

            <div className="space-y-2.5">
              {activeWorkout.exercises.map((ex, idx) => (
                <div key={idx} className={`rounded-xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${checked[idx] ? 'bg-emerald-500/10 border-emerald-500/30' : 'gms-well'}`}>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={Boolean(checked[idx])} onChange={(e) => setChecked({ ...checked, [idx]: e.target.checked })} className="h-4.5 w-4.5 accent-[#E32636]" />
                    <div>
                      <div className="font-semibold text-white">{ex.name}</div>
                      <div className="text-[12px] text-[#A0A0A0]">{ex.sets} × {ex.reps}</div>
                    </div>
                  </label>
                  <input
                    placeholder="Weight (kg)"
                    value={actualWeights[idx] ?? ''}
                    onChange={(e) => setActualWeights({ ...actualWeights, [idx]: e.target.value })}
                    className="h-9 w-28 rounded-lg bg-[#0B0B0C] border border-white/10 px-2.5 text-[13px] text-white"
                  />
                </div>
              ))}
            </div>

            <Field label="Session Feedback (Optional)">
              <input className={inputCls} placeholder="How did the workout feel today?" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </Field>

            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setSessionOpen(false)} className={btnSecondaryCls}>Cancel</button>
              <button type="button" onClick={finishWorkout} className={btnPrimaryCls}><CheckCircle2 className="h-4 w-4" /> Finish &amp; Save Workout</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
