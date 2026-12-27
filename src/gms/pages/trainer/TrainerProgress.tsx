import { useMemo, useState } from 'react';
import { Plus, FileText, Sparkles, Printer, Award } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCompactCls } from '../../components/UiPrimitives';

const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function TrainerProgress() {
  const { db, addExercisePerformance, addProgressPhoto, saveProgressReport } = useGms();
  const { trainerId, branchId, myMembers } = useTrainerScope();
  const [memberId, setMemberId] = useState(myMembers[0]?.id ?? '');
  const [perfOpen, setPerfOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [reportDraft, setReportDraft] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [photoData, setPhotoData] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [perfForm, setPerfForm] = useState({ exerciseName: 'Incline Dumbbell Press', weightKg: '25', sets: '3', reps: '10', restSec: '75' });

  const member = myMembers.find((m) => m.id === memberId);
  const weightData = useMemo(
    () => db.progressRecords.filter((p) => p.memberId === memberId).sort((a, b) => a.date.localeCompare(b.date)).map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), weight: p.weightKg })),
    [db.progressRecords, memberId]
  );
  const perfLogs = useMemo(
    () => (db.exercisePerformance ?? []).filter((p) => p.memberId === memberId).sort((a, b) => a.date.localeCompare(b.date)),
    [db.exercisePerformance, memberId]
  );
  const strengthData = perfLogs.filter((p) => p.exerciseName === perfForm.exerciseName).map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), kg: p.weightKg }));
  const savedReports = (db.progressReports ?? []).filter((r) => r.memberId === memberId);
  const photos = db.progressRecords.filter((p) => p.memberId === memberId && p.photoUrl);

  const generateDraftReport = () => {
    if (!member) return;
    const firstW = weightData[0]?.weight;
    const lastW = weightData[weightData.length - 1]?.weight;
    const wDelta = firstW && lastW ? (lastW - firstW).toFixed(1) : '0';
    const prs = perfLogs.filter((p) => p.isPR).length;
    setReportDraft(
      `[Simulated AI Summary — Review & Edit Before Sharing]\nMember: ${member.fullName} (${member.id})\nGoal: ${member.fitnessGoal}\nWeight Change: ${wDelta} kg (from ${firstW ?? member.weightKg} kg to ${lastW ?? member.weightKg} kg)\nPRs Logged: ${prs}\nTotal Recorded Visits: ${member.totalVisits}\n\nRecommendations: Maintain consistent 4-day training adherence and reassess body measurements in 4 weeks. (Not medical advice.)`
    );
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Analytics & Reports"
        title="Member Progress"
        subtitle="Track weight, exercise strength progression, consent-gated photos, and AI-assisted progress reports."
        actions={
          <>
            <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={selectCompactCls}>
              {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
            </select>
            <button type="button" onClick={() => setPerfOpen(true)} className={btnSecondaryCls}><Award className="h-4 w-4 text-amber-300" /> Log Lift PR</button>
            <button type="button" onClick={() => setPhotoOpen(true)} className={btnSecondaryCls}><Plus className="h-4 w-4" /> Progress Photo</button>
            <button type="button" onClick={generateDraftReport} className={btnPrimaryCls}><Sparkles className="h-4 w-4" /> AI Report</button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionCard title="Weight Progression (kg)">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" stroke="#8E8E93" fontSize={12} />
                <YAxis domain={['auto', 'auto']} stroke="#8E8E93" fontSize={12} />
                <Tooltip contentStyle={TOOLTIP} />
                <Line type="monotone" dataKey="weight" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Exercise Strength Progression"
          action={
            <select className="h-9 rounded-lg bg-[#141416] border border-white/10 px-3 text-[13px] text-white" value={perfForm.exerciseName} onChange={(e) => setPerfForm({ ...perfForm, exerciseName: e.target.value })}>
              {Array.from(new Set(['Incline Dumbbell Press', 'Barbell Back Squat', ...perfLogs.map((p) => p.exerciseName)])).map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          }
        >
          {strengthData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-[#8E8E93]">No lifts recorded for {perfForm.exerciseName} yet.</div>
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={strengthData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#8E8E93" fontSize={12} />
                  <YAxis stroke="#8E8E93" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP} />
                  <Line type="monotone" dataKey="kg" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4, fill: '#10B981' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Consent-Gated Progress Photos */}
      {photos.length > 0 && (
        <SectionCard title="Private Progress Photos (Consent Verified)">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {photos.map((p) => (
              <div key={p.id} className="gms-well rounded-xl overflow-hidden">
                <img src={p.photoUrl} alt="Progress" className="h-44 w-full object-cover" />
                <div className="p-3 text-[12.5px]"><div className="text-white font-semibold">{formatDateDMY(p.date)} · {p.weightKg} kg</div><div className="text-[#8E8E93]">{p.note}</div></div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* AI Draft Review & Saved Reports */}
      {reportDraft !== null && (
        <SectionCard title="Draft Progress Report (Trainer Approval Required)">
          <textarea rows={8} className={`${inputCls} h-auto py-3 font-mono text-[13.5px]`} value={reportDraft} onChange={(e) => setReportDraft(e.target.value)} />
          <div className="flex flex-wrap justify-end gap-2.5 mt-4">
            <button type="button" onClick={() => window.print()} className={btnSecondaryCls}><Printer className="h-4 w-4" /> Export PDF</button>
            <button
              type="button"
              onClick={() => {
                if (!member) return;
                saveProgressReport({
                  trainerId, memberId: member.id, branchId,
                  title: `Progress Report — ${formatDateDMY(todayIso())}`,
                  status: 'Approved', summary: reportDraft,
                  strengthNotes: `${perfLogs.filter((p) => p.isPR).length} PRs logged`,
                  attendanceNotes: `${member.totalVisits} total visits`,
                  attentionAreas: 'Maintain consistency', recommendations: 'Continue progressive overload',
                  nextAssessmentDate: todayIso(),
                });
                setReportDraft(null);
              }}
              className={btnPrimaryCls}
            >
              Approve &amp; Save Report
            </button>
          </div>
        </SectionCard>
      )}

      <SectionCard title="Saved Progress Reports">
        {savedReports.length === 0 ? (
          <div className="py-6 text-center text-[#8E8E93]">No saved reports yet. Click <strong>AI Report</strong> to generate one from real records.</div>
        ) : (
          <div className="space-y-3">
            {savedReports.map((r) => (
              <div key={r.id} className="gms-well rounded-xl p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-white inline-flex items-center gap-2"><FileText className="h-4 w-4 text-[#E32636]" /> {r.title}</div>
                  <StatusBadge label={r.status} tone="green" />
                </div>
                <p className="text-[13.5px] text-[#C4C4C8] whitespace-pre-line">{r.summary}</p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Modals */}
      <Modal open={perfOpen} title="Log Exercise Performance" onClose={() => setPerfOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addExercisePerformance({
              trainerId, memberId, branchId, exerciseName: perfForm.exerciseName,
              date: todayIso(), weightKg: Number(perfForm.weightKg) || 0,
              sets: Number(perfForm.sets) || 3, reps: perfForm.reps,
              restSec: Number(perfForm.restSec) || 60, completed: true,
            });
            setPerfOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Exercise"><input required className={inputCls} value={perfForm.exerciseName} onChange={(e) => setPerfForm({ ...perfForm, exerciseName: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Weight (kg)"><input type="number" step="0.5" required className={inputCls} value={perfForm.weightKg} onChange={(e) => setPerfForm({ ...perfForm, weightKg: e.target.value })} /></Field>
            <Field label="Sets"><input type="number" required className={inputCls} value={perfForm.sets} onChange={(e) => setPerfForm({ ...perfForm, sets: e.target.value })} /></Field>
            <Field label="Reps"><input required className={inputCls} value={perfForm.reps} onChange={(e) => setPerfForm({ ...perfForm, reps: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setPerfOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Lift</button></div>
        </form>
      </Modal>

      <Modal open={photoOpen} title="Upload Private Progress Photo" onClose={() => setPhotoOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!consent || !photoData || !member) return;
            addProgressPhoto(member.id, member.weightKg, photoNote || 'Progress photo', photoData, true);
            setPhotoOpen(false); setConsent(false); setPhotoData(''); setPhotoNote('');
          }}
          className="space-y-4"
        >
          <Field label="Select Image">
            <input type="file" accept="image/*" required className="w-full text-[13px] text-[#A0A0A0] pt-2" onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f || f.size > 1_500_000) return;
              const r = new FileReader();
              r.onload = () => typeof r.result === 'string' && setPhotoData(r.result);
              r.readAsDataURL(f);
            }} />
          </Field>
          <Field label="Note"><input className={inputCls} value={photoNote} onChange={(e) => setPhotoNote(e.target.value)} /></Field>
          <label className="flex items-start gap-2.5 text-[13.5px] text-[#E4E4E7] cursor-pointer">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#E32636]" />
            I confirm the member gave explicit consent to store this private progress photograph.
          </label>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setPhotoOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Upload Securely</button></div>
        </form>
      </Modal>
    </div>
  );
}
