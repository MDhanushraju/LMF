import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Dumbbell, BookOpen, Copy, Library, Sparkles, ArrowLeftRight, Plus } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';
import { TrainerWorkoutPlans } from './TrainerWorkoutPlans';
import { TrainerExercises } from './TrainerExercises';
import { TrainerKnowledge } from './TrainerKnowledge';
import { TrainerAiLab } from './TrainerAiLab';

type WorkoutTab = 'plans' | 'exercises' | 'templates' | 'handover' | 'knowledge' | 'ai';
const VALID_TABS: WorkoutTab[] = ['plans', 'exercises', 'templates', 'handover', 'knowledge', 'ai'];

export function TrainerWorkoutsPage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as WorkoutTab | null;
  const tab: WorkoutTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'plans';
  const { db, saveSessionHandover } = useGms();
  const { allMembers, trainerId, branchId } = useTrainerScope();

  const [hoOpen, setHoOpen] = useState(false);
  const [hoForm, setHoForm] = useState({
    memberId: allMembers[0]?.id ?? '',
    exercisesCompleted: '',
    exercisesPending: '',
    setsRepsSummary: '',
    weightsUsed: '',
    memberPerformance: '',
    memberFeedback: '',
    nextSteps: '',
    pendingTasks: '',
  });

  const setTab = (next: WorkoutTab) => {
    setParams(next === 'plans' ? {} : { tab: next }, { replace: true });
  };

  const handovers = db.sessionHandovers ?? [];

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Training & Continuity"
        title="Workout Management"
        subtitle="Active workout plans, version history, QR codes, exercise library, reusable templates, session handover notes, knowledge centre, and AI workout drafting."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<WorkoutTab>
          layoutId="trainer-workouts-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Workout Plans', value: 'plans', icon: <Dumbbell className="h-4 w-4" /> },
            { label: 'Exercise Library', value: 'exercises', icon: <BookOpen className="h-4 w-4" /> },
            { label: 'Templates', value: 'templates', icon: <Copy className="h-4 w-4" /> },
            { label: 'Handover Notes', value: 'handover', icon: <ArrowLeftRight className="h-4 w-4" /> },
            { label: 'Knowledge Centre', value: 'knowledge', icon: <Library className="h-4 w-4" /> },
            { label: 'AI Assistant', value: 'ai', icon: <Sparkles className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'plans' && <TrainerWorkoutPlans key="plans" embedded defaultTab="assigned" />}
      {tab === 'exercises' && <TrainerExercises embedded />}
      {tab === 'templates' && <TrainerWorkoutPlans key="templates" embedded defaultTab="templates" />}

      {tab === 'handover' && (
        <SectionCard
          title="Session Handover Notes"
          subtitle="Record completed/pending exercises and coaching cues so covering trainers continue seamlessly without starting from zero."
          action={<button type="button" onClick={() => setHoOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Record Handover</button>}
        >
          {handovers.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No handover notes logged yet.</div>
          ) : (
            <div className="space-y-4">
              {handovers.map((h) => {
                const mem = db.members.find((m) => m.id === h.memberId);
                const orig = db.trainers.find((t) => t.id === h.originalTrainerId);
                return (
                  <div key={h.id} className="gms-well rounded-xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-white text-[15px]">{mem?.fullName ?? h.memberId}</span>
                        <span className="text-[12.5px] text-[#8E8E93] ml-2">by {orig?.name ?? h.originalTrainerId} · {formatDateDMY(h.date)}</span>
                      </div>
                      <StatusBadge label={h.status} tone={h.status === 'Accepted' || h.status === 'Completed' ? 'green' : 'amber'} />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5 text-[13px] text-[#C4C4C8]">
                      <div><strong className="text-emerald-400">Completed:</strong> {h.exercisesCompleted}</div>
                      <div><strong className="text-amber-300">Pending:</strong> {h.exercisesPending}</div>
                      <div><strong className="text-white">Sets / Reps:</strong> {h.setsRepsSummary}</div>
                      <div><strong className="text-white">Weights:</strong> {h.weightsUsed}</div>
                    </div>
                    <div className="text-[13px] text-[#A0A0A0]"><strong className="text-white">Performance:</strong> {h.memberPerformance}</div>
                    <div className="text-[13px] text-emerald-300"><strong>Next Steps:</strong> {h.nextSteps}</div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'knowledge' && <TrainerKnowledge embedded />}
      {tab === 'ai' && <TrainerAiLab embedded initialTab="ai-plan" />}

      <Modal open={hoOpen} title="Record Session Handover Note" onClose={() => setHoOpen(false)} maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSessionHandover({
              ...hoForm,
              branchId,
              originalTrainerId: trainerId,
              replacementTrainerId: null,
              status: 'Handover Submitted',
            });
            setHoOpen(false);
          }}
          className="space-y-3.5"
        >
          <Field label="Member"><select className={selectCls} value={hoForm.memberId} onChange={(e) => setHoForm({ ...hoForm, memberId: e.target.value })}>{allMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}</select></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Exercises Completed"><input required className={inputCls} value={hoForm.exercisesCompleted} onChange={(e) => setHoForm({ ...hoForm, exercisesCompleted: e.target.value })} /></Field>
            <Field label="Exercises Not Completed"><input className={inputCls} value={hoForm.exercisesPending} onChange={(e) => setHoForm({ ...hoForm, exercisesPending: e.target.value })} /></Field>
            <Field label="Sets & Reps"><input className={inputCls} value={hoForm.setsRepsSummary} onChange={(e) => setHoForm({ ...hoForm, setsRepsSummary: e.target.value })} /></Field>
            <Field label="Weights Used"><input className={inputCls} value={hoForm.weightsUsed} onChange={(e) => setHoForm({ ...hoForm, weightsUsed: e.target.value })} /></Field>
          </div>
          <Field label="Member Performance"><input required className={inputCls} value={hoForm.memberPerformance} onChange={(e) => setHoForm({ ...hoForm, memberPerformance: e.target.value })} /></Field>
          <Field label="Recommended Next Steps"><textarea required rows={2} className={`${inputCls} h-auto py-3`} value={hoForm.nextSteps} onChange={(e) => setHoForm({ ...hoForm, nextSteps: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setHoOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Handover Note</button></div>
        </form>
      </Modal>
    </div>
  );
}
