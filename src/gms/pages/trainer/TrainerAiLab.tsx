import { useState } from 'react';
import { Sparkles, Camera, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { todayIso } from '../../utils';
import { Field, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function TrainerAiLab({ embedded = false, initialTab = 'ai-plan' }: { embedded?: boolean; initialTab?: 'ai-plan' | 'cv' } = {}) {
  const { saveWorkoutPlan } = useGms();
  const { trainerId, trainer, branchId, myMembers } = useTrainerScope();
  const [tab, setTab] = useState<'ai-plan' | 'cv'>(initialTab);
  const [form, setForm] = useState({
    memberId: myMembers[0]?.id ?? '',
    goal: 'Strength & Lean Muscle',
    experience: 'Intermediate',
    daysPerWeek: '4',
    equipment: 'Full Commercial Gym',
    limitations: '',
  });
  const [suggestion, setSuggestion] = useState<{ title: string; exercises: { name: string; sets: number; reps: string; restSec: number }[] } | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const generatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const isFatLoss = form.goal.toLowerCase().includes('loss') || form.goal.toLowerCase().includes('fat');
    setSuggestion({
      title: `AI Draft: ${form.goal} (${form.daysPerWeek}d/wk)`,
      exercises: isFatLoss
        ? [
            { name: 'Goblet Squat', sets: 3, reps: '15', restSec: 45 },
            { name: 'Incline Dumbbell Press', sets: 3, reps: '12', restSec: 60 },
            { name: 'Kettlebell Swing', sets: 4, reps: '15', restSec: 60 },
            { name: 'Plank Hold', sets: 3, reps: '45s', restSec: 45 },
          ]
        : [
            { name: 'Barbell Back Squat', sets: 4, reps: '6–8', restSec: 120 },
            { name: 'Barbell Bench Press', sets: 4, reps: '8', restSec: 90 },
            { name: 'Romanian Deadlift', sets: 3, reps: '8–10', restSec: 120 },
            { name: 'Overhead Press', sets: 3, reps: '8–10', restSec: 90 },
          ],
    });
  };

  return (
    <div className="space-y-6 w-full">
      {!embedded && (
        <>
          <PageHeader
            eyebrow="Future-Ready Coaching Tools"
            title="AI Assistant & Form Analysis"
            subtitle="Simulated AI workout suggestions (trainer approval required) and FORMFIT / MediaPipe computer vision integration scaffold."
          />

          <SegmentedControl<'ai-plan' | 'cv'>
            layoutId="ai-lab-tab"
            value={tab}
            onChange={setTab}
            options={[
              { label: 'AI Workout Assistant (Simulated)', value: 'ai-plan', icon: <Sparkles className="h-4 w-4" /> },
              { label: 'Computer Vision — FORMFIT (Scaffold)', value: 'cv', icon: <Camera className="h-4 w-4" /> },
            ]}
          />
        </>
      )}

      {tab === 'ai-plan' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Generate Workout Draft" subtitle="Demo mode — clearly labelled simulated AI suggestion" className="xl:col-span-5">
            <form onSubmit={generatePlan} className="space-y-4">
              <Field label="Target Member"><select className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>{myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</select></Field>
              <Field label="Fitness Goal"><input className={inputCls} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Experience"><select className={selectCls} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field>
                <Field label="Days / Week"><select className={selectCls} value={form.daysPerWeek} onChange={(e) => setForm({ ...form, daysPerWeek: e.target.value })}><option>3</option><option>4</option><option>5</option></select></Field>
              </div>
              <Field label="Voluntary Limitations (Optional)"><input className={inputCls} placeholder="e.g., avoid deep overhead loads" value={form.limitations} onChange={(e) => setForm({ ...form, limitations: e.target.value })} /></Field>
              <button type="submit" className={`${btnPrimaryCls} w-full`}><Sparkles className="h-4 w-4" /> Generate Draft Suggestion</button>
            </form>
          </SectionCard>

          <SectionCard title="Trainer Review & Approval" className="xl:col-span-7">
            <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[13px] text-amber-200 flex items-start gap-2 mb-4">
              <ShieldAlert className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>AI suggestions are simulated demos — <strong>not medical advice</strong> and never guarantee outcomes. Trainer approval is mandatory before assigning to any member.</span>
            </div>

            {!suggestion ? (
              <div className="py-12 text-center text-[#8E8E93]">Submit member preferences to preview a draft suggestion.</div>
            ) : (
              <div className="space-y-4">
                <div className="font-semibold text-white text-[17px]">{suggestion.title}</div>
                <div className="space-y-2.5">
                  {suggestion.exercises.map((ex) => (
                    <div key={ex.name} className="gms-well rounded-xl px-4 py-3 flex justify-between text-[14px]">
                      <span className="text-white font-medium">{ex.name}</span>
                      <span className="text-[#A0A0A0]">{ex.sets} × {ex.reps} · {ex.restSec}s rest</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    saveWorkoutPlan({
                      trainerId, branchId, memberId: form.memberId,
                      title: suggestion.title.replace('AI Draft: ', ''),
                      schedule: `${form.daysPerWeek} Days / Week`,
                      fitnessGoal: form.goal, durationWeeks: 6, frequencyPerWeek: Number(form.daysPerWeek) || 4,
                      startDate: todayIso(), status: 'Active',
                      notes: `Approved by ${trainer?.name} from AI Lab suggestion.${form.limitations ? ` Note: ${form.limitations}` : ''}`,
                      exercises: suggestion.exercises, createdBy: trainer?.name,
                    });
                    setSavedMsg('Plan approved and assigned to member!');
                  }}
                  className={btnPrimaryCls}
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve &amp; Assign to Member
                </button>
                {savedMsg && <div className="text-[13.5px] text-emerald-400">{savedMsg}</div>}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === 'cv' && (
        <SectionCard
          title="FORMFIT — Computer Vision Exercise Analysis"
          subtitle="Architecture scaffold ready for MediaPipe Pose / camera API integration"
          action={<StatusBadge label="Integration Pending" tone="amber" />}
        >
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13.5px] text-[#C4C4C8] mb-5">
            Camera-based landmark detection, rep counting, and movement analysis are <strong>not connected in this demo build</strong>. This screen defines the future integration point for <strong>MediaPipe Pose / FORMFIT</strong> without presenting automated cues as medical or injury-prevention guarantees.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {['Squats', 'Push-ups', 'Bicep Curls'].map((ex) => (
              <div key={ex} className="gms-well rounded-xl p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white text-[16px]">{ex}</span>
                  <Camera className="h-4.5 w-4.5 text-[#E32636]" />
                </div>
                <div className="text-[12.5px] text-[#8E8E93] space-y-1">
                  <div>• Pose landmark stream (planned)</div>
                  <div>• Repetition counter &amp; ROM (planned)</div>
                  <div>• Tempo &amp; consistency summary (planned)</div>
                </div>
                <div className="pt-2"><StatusBadge label="Awaiting Camera SDK" tone="grey" /></div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
