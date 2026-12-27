import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldAlert,
  Dumbbell,
  ClipboardList,
  Target,
  Moon,
  Lock,
  Plus,
  Calendar,
  TrendingUp,
  BellRing,
  Sparkles,
  CheckCircle2,
  User,
  PackageCheck,
  Clock,
  MessageSquarePlus,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { MemberGoalRecord, MemberQueryCategory, MemberQueryRecord, MemberTrainingNoteRecord } from '../../types';
import { calcAge, formatDateDMY, todayIso } from '../../utils';
import { ActivityHeatmap } from '../../components/ActivityHeatmap';
import { Field, Modal, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

type MemberTab = 'overview' | 'timeline' | 'assessment' | 'progress' | 'workout' | 'attendance' | 'recovery' | 'follow-ups' | 'notes';
const VALID_TABS: MemberTab[] = ['overview', 'timeline', 'assessment', 'progress', 'workout', 'attendance', 'recovery', 'follow-ups', 'notes'];
const GOAL_CATEGORIES: MemberGoalRecord['category'][] = [
  'Weight Loss', 'Muscle Building', 'Strength Improvement', 'General Fitness', 'Endurance', 'Flexibility', 'Fitness Maintenance',
];
const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function TrainerMemberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as MemberTab | null;
  const tab: MemberTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'overview';

  const setTab = (next: MemberTab) => {
    setParams(next === 'overview' ? {} : { tab: next }, { replace: true });
  };

  const { db, saveMemberGoal, addRecoveryRecord, saveMemberTrainingNote, addFitnessAssessment, addExercisePerformance, saveFollowUp, saveProgressReport, createMemberQuery } = useGms();
  const { getMemberRelation, getActiveCoverage, canEditMember, trainerId, trainer, branchId } = useTrainerScope();

  const [goalOpen, setGoalOpen] = useState(false);
  const [recOpen, setRecOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [asmOpen, setAsmOpen] = useState(false);
  const [liftOpen, setLiftOpen] = useState(false);
  const [fuOpen, setFuOpen] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [queryForm, setQueryForm] = useState({ category: 'Workout Clarification' as MemberQueryCategory, title: '', description: '', priority: 'Medium' as MemberQueryRecord['priority'] });
  const [aiDraft, setAiDraft] = useState<string | null>(null);

  const [goalForm, setGoalForm] = useState({
    category: 'Strength Improvement' as MemberGoalRecord['category'],
    name: '', startValue: '0', currentValue: '0', targetValue: '10', unit: 'kg', targetDate: todayIso(), notes: '',
  });
  const [recForm, setRecForm] = useState({
    restDaysPerWeek: '2', trainingFrequency: '4', avgDurationMin: '60', fatigueLevel: '2' as '1'|'2'|'3'|'4'|'5', notes: '', recommendations: '',
  });
  const [noteForm, setNoteForm] = useState({
    category: 'Limitation' as MemberTrainingNoteRecord['category'], content: '',
  });
  const [asmForm, setAsmForm] = useState({
    heightCm: '175', weightKg: '74', experience: 'Intermediate' as 'Beginner'|'Intermediate'|'Advanced',
    activityLevel: 'Moderate' as 'Sedentary'|'Light'|'Moderate'|'Very Active',
    chest: '100', waist: '82', hips: '95', rightArm: '34.5', rightThigh: '56', notes: '',
  });
  const [liftForm, setLiftForm] = useState({ exerciseName: 'Barbell Back Squat', weightKg: '85', sets: '4', reps: '8' });
  const [fuForm, setFuForm] = useState({ reason: 'Training check-in', note: '', dueDate: todayIso() });

  const member = db.members.find((m) => m.id === id);

  const weightChart = useMemo(
    () =>
      member
        ? db.progressRecords
            .filter((p) => p.memberId === member.id)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), weight: p.weightKg }))
        : [],
    [db.progressRecords, member]
  );

  if (!member) {
    return (
      <div className="gms-card rounded-2xl p-12 text-center space-y-4 max-w-xl mx-auto mt-10">
        <div className="h-14 w-14 mx-auto rounded-2xl bg-[#E32636]/15 border border-[#E32636]/35 flex items-center justify-center text-[#E32636]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="text-[22px] font-semibold text-white">Member Not Found</h2>
        <Link to="/trainer/members" className={btnSecondaryCls}><ArrowLeft className="h-4 w-4" /> Back to My Members</Link>
      </div>
    );
  }

  const relation = getMemberRelation(member.id);
  const editable = canEditMember(member.id);
  const activeCov = getActiveCoverage(member.id);
  const assignedTrainer = db.trainers.find((t) => t.id === member.assignedTrainerId);
  const memberBranch = db.branches.find((b) => b.id === member.branchId);
  const memberQueries = (db.memberQueries ?? []).filter((q) => q.memberId === member.id);
  const memberCoverages = (db.trainerCoverages ?? []).filter((c) => c.memberId === member.id);
  const memberHandovers = (db.sessionHandovers ?? []).filter((h) => h.memberId === member.id);

  const plans = db.workoutPlans.filter((w) => w.memberId === member.id && !w.isTemplate);
  const activePlan = plans.find((p) => p.status !== 'Archived');
  const pkgs = (db.trainingPackages ?? []).filter((p) => p.memberId === member.id);
  const assessments = (db.fitnessAssessments ?? []).filter((a) => a.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date));
  const sessions = (db.trainingSessions ?? []).filter((s) => s.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date));
  const att = db.attendance.filter((a) => a.memberId === member.id);
  const reassignments = (db.reassignmentHistory ?? []).filter((r) => r.memberId === member.id);
  const goals = (db.memberGoals ?? []).filter((g) => g.memberId === member.id);
  const recovery = (db.recoveryRecords ?? []).filter((r) => r.memberId === member.id);
  const notes = (db.memberTrainingNotes ?? []).filter((n) => n.memberId === member.id);
  const followUps = (db.followUps ?? []).filter((f) => f.memberId === member.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lifts = (db.exercisePerformance ?? []).filter((p) => p.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date));

  const calcPct = (g: MemberGoalRecord) => {
    const span = g.targetValue - g.startValue;
    if (span === 0) return 100;
    return Math.max(0, Math.min(100, Math.round(((g.currentValue - g.startValue) / span) * 100)));
  };

  return (
    <div className="space-y-6 w-full">
      <Link to="/trainer/members" className="inline-flex items-center gap-2 text-[13.5px] text-[#8E8E93] hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to My Members
      </Link>

      {/* Member Header + 6 Contextual Actions */}
      <div className="gms-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-xl font-bold text-white shrink-0">
              {member.initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-bold text-white">{member.fullName}</h1>
                <StatusBadge label={member.status} tone={member.status === 'Active' ? 'green' : 'red'} />
                {relation === 'MY_MEMBER' && <StatusBadge label="MY MEMBER" tone="green" />}
                {relation === 'COVERING' && <StatusBadge label={`COVERING till ${formatDateDMY(activeCov?.endDate ?? '')}`} tone="blue" />}
                {relation === 'OTHER_TRAINER' && <StatusBadge label="OTHER TRAINER'S MEMBER · Read-Only" tone="grey" />}
                {relation === 'UNASSIGNED' && <StatusBadge label="UNASSIGNED" tone="amber" />}
              </div>
              <div className="text-[13.5px] text-[#A0A0A0] mt-1">
                {member.id} · {memberBranch?.name} · {calcAge(member.dob)} yrs · {member.fitnessGoal} · Valid till {formatDateDMY(member.expiryDate)}
              </div>
              <div className="text-[12.5px] text-[#8E8E93] mt-1">
                Assigned Trainer: <strong className="text-white">{assignedTrainer?.name ?? 'None'}</strong>
                {assignedTrainer ? ` (${assignedTrainer.id} · ${assignedTrainer.specialization} · ${assignedTrainer.availabilityStatus ?? 'Available'})` : ''}
              </div>
            </div>
          </div>
          <div className="gms-well rounded-xl px-4 py-3 text-right">
            <div className="text-[11.5px] text-[#8E8E93]">Current / Target Weight</div>
            <div className="text-[18px] font-bold text-white tabular-nums">{member.weightKg} kg → {member.targetWeightKg} kg</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-4 border-t border-white/[0.06]">
          <button type="button" onClick={() => setQueryOpen(true)} className={`${btnPrimaryCls} h-9 px-3 text-[13px]`}><MessageSquarePlus className="h-3.5 w-3.5" /> Raise Member Query</button>
          {editable && <button type="button" onClick={() => navigate('/trainer/workouts?tab=plans')} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><Dumbbell className="h-3.5 w-3.5 text-[#E32636]" /> Create Workout</button>}
          {editable && <button type="button" onClick={() => navigate('/trainer/schedule')} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><Calendar className="h-3.5 w-3.5" /> Schedule Session</button>}
          {editable && <button type="button" onClick={() => { setTab('assessment'); setAsmOpen(true); }} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><ClipboardList className="h-3.5 w-3.5" /> Record Assessment</button>}
          {editable && <button type="button" onClick={() => { setTab('progress'); setLiftOpen(true); }} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><TrendingUp className="h-3.5 w-3.5" /> Update Progress</button>}
          <button type="button" onClick={() => { setTab('follow-ups'); setFuOpen(true); }} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><BellRing className="h-3.5 w-3.5" /> Add Follow-up</button>
          <button type="button" onClick={() => setTab('attendance')} className={`${btnSecondaryCls} h-9 px-3 text-[13px]`}><CheckCircle2 className="h-3.5 w-3.5" /> View Attendance</button>
        </div>
      </div>

      {/* 8 Internal Tabs (A–H) */}
      <div className="overflow-x-auto pb-1">
        <SegmentedControl<MemberTab>
          layoutId="member-detail-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Overview', value: 'overview', icon: <User className="h-3.5 w-3.5" /> },
            { label: 'History Timeline', value: 'timeline', icon: <Clock className="h-3.5 w-3.5" /> },
            { label: 'Assessment', value: 'assessment', icon: <ClipboardList className="h-3.5 w-3.5" /> },
            { label: 'Progress', value: 'progress', icon: <TrendingUp className="h-3.5 w-3.5" /> },
            { label: 'Workout', value: 'workout', icon: <Dumbbell className="h-3.5 w-3.5" /> },
            { label: 'Attendance', value: 'attendance', icon: <Calendar className="h-3.5 w-3.5" /> },
            { label: 'Recovery', value: 'recovery', icon: <Moon className="h-3.5 w-3.5" /> },
            { label: 'Follow-ups', value: 'follow-ups', icon: <BellRing className="h-3.5 w-3.5" /> },
            { label: 'Notes', value: 'notes', icon: <Lock className="h-3.5 w-3.5" /> },
          ]}
        />
      </div>

      {/* A. OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Member Summary" className="xl:col-span-7">
            <div className="grid sm:grid-cols-2 gap-3.5 text-[14px]">
              <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Fitness Goal</div><div className="font-semibold text-white mt-0.5">{member.fitnessGoal}</div></div>
              <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Training Started</div><div className="font-semibold text-white mt-0.5">{formatDateDMY(member.registrationDate)}</div></div>
              <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Membership Status</div><div className="mt-1"><StatusBadge label={`${member.status} · till ${formatDateDMY(member.expiryDate)}`} tone={member.status === 'Active' ? 'green' : 'red'} /></div></div>
              <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Assigned Workout Plan</div><div className="font-semibold text-white mt-0.5">{activePlan?.title ?? 'Not assigned'}</div></div>
            </div>
            {reassignments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-1.5">
                <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#E32636]">Reassignment History</div>
                {reassignments.map((r) => (
                  <div key={r.id} className="text-[13px] text-[#A0A0A0]">{formatDateDMY(r.date)}: {r.fromTrainerId ?? 'Unassigned'} → {r.toTrainerId ?? 'Unassigned'} · {r.note}</div>
                ))}
              </div>
            )}
          </SectionCard>
          <SectionCard title="Recent Activity" className="xl:col-span-5">
            <div className="space-y-2.5 text-[13.5px]">
              {sessions.slice(0, 3).map((s) => (
                <div key={s.id} className="gms-well rounded-xl p-3 flex justify-between items-center gap-2">
                  <div>
                    <div className="font-semibold text-white">{s.workoutType}</div>
                    <div className="text-[12px] text-[#8E8E93]">{formatDateDMY(s.date)} · {s.durationMin} min</div>
                  </div>
                  <StatusBadge label={s.status} tone={s.status === 'Completed' ? 'green' : 'amber'} />
                </div>
              ))}
              {sessions.length === 0 && <div className="py-6 text-center text-[#8E8E93]">No recent sessions recorded.</div>}
            </div>
          </SectionCard>
        </div>
      )}

      {/* CHRONOLOGICAL TRAINING HISTORY TIMELINE */}
      {tab === 'timeline' && (
        <SectionCard title="Member Training History Timeline" subtitle="Unified chronological log of registration, assessments, workouts, sessions, handovers, coverage & queries.">
          <div className="space-y-3 border-l-2 border-[#E32636]/35 pl-5 ml-2">
            {[
              { date: member.registrationDate, action: 'Member Registered', by: memberBranch?.name ?? 'Club', detail: `Joined with goal: ${member.fitnessGoal}` },
              ...reassignments.map((r) => ({ date: r.date, action: 'Trainer Assignment Changed', by: 'Vice Admin', detail: r.note })),
              ...assessments.map((a) => ({ date: a.date, action: 'Fitness Assessment Recorded', by: db.trainers.find((t) => t.id === a.trainerId)?.name ?? a.trainerId, detail: `${a.weightKg} kg · Waist ${a.measurements.waist} cm` })),
              ...plans.map((p) => ({ date: p.startDate ?? member.registrationDate, action: `Workout Plan: ${p.title} (v${p.version ?? 1})`, by: p.createdBy ?? 'Trainer', detail: p.schedule })),
              ...sessions.map((s) => ({ date: s.date, action: `Session ${s.status}: ${s.workoutType}`, by: db.trainers.find((t) => t.id === s.trainerId)?.name ?? s.trainerId, detail: `${s.durationMin} min · ${s.notes}` })),
              ...memberHandovers.map((h) => ({ date: h.date, action: `Session Handover (${h.status})`, by: db.trainers.find((t) => t.id === h.originalTrainerId)?.name ?? 'Trainer', detail: h.nextSteps })),
              ...memberCoverages.map((c) => ({ date: c.createdAt, action: `Temporary Coverage (${c.status})`, by: c.approvedBy ?? 'Pending Vice Admin', detail: `${c.startDate} → ${c.endDate}: ${c.reason}` })),
              ...memberQueries.map((q) => ({ date: q.createdAt.slice(0, 10), action: `Member Query (${q.status})`, by: q.createdByTrainerName, detail: q.title })),
              ...att.slice(0, 5).map((a) => ({ date: a.date, action: 'Gym Check-in', by: a.device, detail: `${a.checkInTime} (${a.verificationStatus})` })),
            ]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((ev, i) => (
                <div key={i} className="relative gms-well rounded-xl p-3.5">
                  <span aria-hidden="true" className="absolute -left-[27px] top-4 h-3 w-3 rounded-full bg-[#E32636] ring-4 ring-[#0B0B0C]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-white text-[14.5px]">{ev.action}</span>
                    <span className="text-[12px] text-[#8E8E93] tabular-nums">{formatDateDMY(ev.date)}</span>
                  </div>
                  <div className="text-[13px] text-[#A0A0A0] mt-0.5">{ev.detail} · <span className="text-[#C4C4C8]">{ev.by}</span></div>
                </div>
              ))}
          </div>
        </SectionCard>
      )}

      {/* B. FITNESS ASSESSMENT */}
      {tab === 'assessment' && (
        <SectionCard title="Fitness Assessments" subtitle="Coaching indicators only — not medical diagnoses." action={<button type="button" onClick={() => setAsmOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Record Assessment</button>}>
          {assessments.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">No assessments recorded yet.</div>
          ) : (
            <div className="space-y-3">
              {assessments.map((a) => (
                <div key={a.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{formatDateDMY(a.date)} · {a.weightKg} kg / {a.heightCm} cm <span className="text-[12px] text-[#8E8E93]">({a.experience} · {a.activityLevel})</span></div>
                    <div className="text-[13px] text-[#A0A0A0] mt-1">Chest {a.measurements.chest} cm · Waist {a.measurements.waist} cm · Hips {a.measurements.hips} cm · Arm {a.measurements.rightArm} cm · Thigh {a.measurements.rightThigh} cm</div>
                    {a.notes && <div className="text-[12.5px] text-[#C4C4C8] mt-1">{a.notes}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* C. PROGRESS */}
      {tab === 'progress' && (
        <div className="space-y-5">
          <SectionCard
            title="Fitness Goals"
            subtitle="Estimated timelines are coaching guides, not guaranteed results."
            action={<button type="button" onClick={() => setGoalOpen(true)} className={btnSecondaryCls}><Plus className="h-4 w-4" /> Add Goal</button>}
          >
            {goals.length === 0 ? (
              <div className="py-6 text-center text-[#8E8E93]">No structured goals yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {goals.map((g) => {
                  const pct = calcPct(g);
                  return (
                    <div key={g.id} className="gms-well rounded-xl p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#E32636] inline-flex items-center gap-1"><Target className="h-3.5 w-3.5" /> {g.category}</div>
                          <div className="font-semibold text-white text-[15.5px] mt-0.5">{g.name}</div>
                        </div>
                        <StatusBadge label={g.status} tone={g.status === 'Completed' ? 'green' : g.status === 'At Risk' ? 'red' : 'amber'} />
                      </div>
                      <div className="flex justify-between text-[13px] text-[#A0A0A0] tabular-nums">
                        <span>Start: {g.startValue} {g.unit}</span>
                        <span className="text-white font-semibold">Now: {g.currentValue} {g.unit}</span>
                        <span>Target: {g.targetValue} {g.unit}</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                        <div className="h-full rounded-full bg-[#E32636]" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[12px] text-[#8E8E93]">{pct}% complete · Target {formatDateDMY(g.targetDate)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <SectionCard title="Weight Progression (kg)">
              {weightChart.length === 0 ? (
                <div className="h-[220px] flex items-center justify-center text-[#8E8E93]">No weight records yet.</div>
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightChart}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="date" stroke="#8E8E93" fontSize={12} />
                      <YAxis domain={['auto', 'auto']} stroke="#8E8E93" fontSize={12} />
                      <Tooltip contentStyle={TOOLTIP} />
                      <Line type="monotone" dataKey="weight" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            <SectionCard title="AI Progress Summary" subtitle="Simulated — trainer review required" action={<button type="button" onClick={() => setAiDraft(`[Simulated AI Summary — Trainer Verified]\nMember: ${member.fullName} (${member.id})\nCurrent Weight: ${member.weightKg} kg (Target: ${member.targetWeightKg} kg)\nLogged PRs: ${lifts.filter((l) => l.isPR).length} · Total Visits: ${member.totalVisits}\nRecommendation: Keep consistent strength cadence and reassess in 4 weeks.`)} className={btnPrimaryCls}><Sparkles className="h-4 w-4" /> Draft Report</button>}>
              {aiDraft ? (
                <div className="space-y-3">
                  <textarea rows={5} className={`${inputCls} h-auto py-3 font-mono text-[13px]`} value={aiDraft} onChange={(e) => setAiDraft(e.target.value)} />
                  <button type="button" onClick={() => { saveProgressReport({ trainerId, memberId: member.id, branchId, title: `Progress Report — ${formatDateDMY(todayIso())}`, status: 'Approved', summary: aiDraft, strengthNotes: `${lifts.length} lifts`, attendanceNotes: `${member.totalVisits} visits`, attentionAreas: 'Consistency', recommendations: 'Continue progressive overload', nextAssessmentDate: todayIso() }); setAiDraft(null); }} className={btnPrimaryCls}>Approve &amp; Save</button>
                </div>
              ) : (
                <div className="py-10 text-center text-[#8E8E93]">Click <strong>Draft Report</strong> to generate an editable summary from real records.</div>
              )}
            </SectionCard>
          </div>
        </div>
      )}

      {/* D. WORKOUT + PT PACKAGES */}
      {tab === 'workout' && (
        <div className="space-y-5">
          <SectionCard title="Personal Training Packages (Read-Only)" action={<PackageCheck className="h-4 w-4 text-[#E32636]" />}>
            {pkgs.length === 0 ? (
              <div className="py-4 text-[#8E8E93]">No PT package assigned to this member.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pkgs.map((pkg) => {
                  const rem = Math.max(0, pkg.purchasedSessions - pkg.completedSessions);
                  const pct = Math.round((pkg.completedSessions / Math.max(1, pkg.purchasedSessions)) * 100);
                  return (
                    <div key={pkg.id} className="gms-well rounded-xl p-4 space-y-2.5">
                      <div className="flex justify-between items-center gap-2">
                        <div className="font-semibold text-white">{pkg.name}</div>
                        <StatusBadge label={pkg.status} tone={pkg.status === 'Active' ? 'green' : pkg.status === 'Nearly Completed' ? 'amber' : 'red'} />
                      </div>
                      <div className="text-[13px] text-[#A0A0A0] tabular-nums">
                        Purchased: <strong className="text-white">{pkg.purchasedSessions}</strong> · Completed: <strong className="text-emerald-400">{pkg.completedSessions}</strong> · Remaining: <strong className="text-[#ff6b78]">{rem}</strong>
                      </div>
                      <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                        <div className="h-full rounded-full bg-[#E32636]" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[12px] text-[#8E8E93]">Expires {formatDateDMY(pkg.expiryDate)} · Read-only quantities</div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Assigned Workout Plans" action={<Link to="/trainer/workouts?tab=plans" className="text-[13px] font-semibold text-[#E32636] hover:text-white">Manage in Workout Hub →</Link>}>
            {plans.length === 0 ? (
              <div className="py-6 text-center text-[#8E8E93]">No workout plan assigned yet.</div>
            ) : (
              <div className="space-y-3">
                {plans.map((p) => (
                  <div key={p.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white">{p.title} (v{p.version ?? 1})</div>
                      <div className="text-[12.5px] text-[#8E8E93]">{p.schedule} · {p.exercises.length} exercises</div>
                    </div>
                    <StatusBadge label={p.status ?? 'Active'} tone={p.status === 'Active' ? 'green' : 'grey'} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* E. ATTENDANCE */}
      {tab === 'attendance' && (
        <ActivityHeatmap events={att} lockedBranchId={branchId} title="Member Attendance Activity" />
      )}

      {/* F. RECOVERY */}
      {tab === 'recovery' && (
        <SectionCard
          title="Rest & Recovery"
          subtitle="Coaching observations — not medical recommendations."
          action={<button type="button" onClick={() => setRecOpen(true)} className={btnSecondaryCls}><Moon className="h-4 w-4" /> Log Recovery</button>}
        >
          {recovery.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93]">No recovery observations logged.</div>
          ) : (
            <div className="space-y-3">
              {recovery.map((r) => (
                <div key={r.id} className="gms-well rounded-xl p-4 space-y-1.5 text-[13.5px]">
                  <div className="flex justify-between text-white font-semibold">
                    <span>{formatDateDMY(r.date)} · Fatigue {r.fatigueLevel}/5</span>
                    <span className="text-[#A0A0A0]">{r.trainingFrequency}d train / {r.restDaysPerWeek}d rest</span>
                  </div>
                  <div className="text-[#C4C4C8]">{r.notes}</div>
                  {r.recommendations && <div className="text-[12.5px] text-emerald-300">Rec: {r.recommendations}</div>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* G. FOLLOW-UPS */}
      {tab === 'follow-ups' && (
        <SectionCard title="Member Follow-ups" action={<button type="button" onClick={() => setFuOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Add Follow-up</button>}>
          {followUps.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93]">No follow-ups logged for this member.</div>
          ) : (
            <div className="space-y-3">
              {followUps.map((f) => (
                <div key={f.id} className="gms-well rounded-xl p-4 flex justify-between items-center gap-3">
                  <div>
                    <div className="font-semibold text-white">{f.reason}</div>
                    <div className="text-[13px] text-[#A0A0A0]">{f.note} · Due {formatDateDMY(f.dueDate)}</div>
                  </div>
                  <StatusBadge label={f.status} tone={f.status === 'Completed' ? 'green' : 'amber'} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* H. IMPORTANT NOTES */}
      {tab === 'notes' && (
        !editable ? (
          <SectionCard title="Restricted Training & Safety Notes">
            <div className="py-10 text-center space-y-2">
              <Lock className="h-8 w-8 text-[#E32636] mx-auto" />
              <div className="font-semibold text-white">Restricted Information</div>
              <p className="text-[13.5px] text-[#A0A0A0] max-w-md mx-auto">
                Sensitive personal notes are visible only to the permanently assigned trainer, an approved temporary coverage trainer, or authorised administrators.
              </p>
            </div>
          </SectionCard>
        ) : (
        <SectionCard
          title="Restricted Training & Safety Notes"
          subtitle="Voluntarily shared — access limited to assigned trainer & admins."
          action={<button type="button" onClick={() => setNoteOpen(true)} className={btnSecondaryCls}><Lock className="h-4 w-4" /> Add Note</button>}
        >
          {notes.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93]">No restricted notes logged.</div>
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div key={n.id} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                  <div className="flex justify-between items-center gap-2">
                    <StatusBadge label={n.category} tone="amber" />
                    <span className="text-[11.5px] text-[#A0A0A0]">Updated {formatDateDMY(n.updatedAt)} by {n.updatedBy}</span>
                  </div>
                  <p className="text-[13.5px] text-[#E4E4E7]">{n.content}</p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
        )
      )}

      {/* Raise Member Query Modal */}
      <Modal open={queryOpen} title={`Raise Query — ${member.fullName}`} subtitle="Visible to the assigned trainer and Vice Admin for cross-trainer coordination." onClose={() => setQueryOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMemberQuery({
              memberId: member.id,
              memberName: member.fullName,
              branchId: member.branchId,
              assignedTrainerId: member.assignedTrainerId,
              createdByTrainerId: trainerId,
              createdByTrainerName: trainer?.name ?? 'Trainer',
              category: queryForm.category,
              title: queryForm.title.trim(),
              description: queryForm.description.trim(),
              priority: queryForm.priority,
            });
            setQueryOpen(false);
            setQueryForm({ category: 'Workout Clarification', title: '', description: '', priority: 'Medium' });
            setTab('timeline');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select className={selectCls} value={queryForm.category} onChange={(e) => setQueryForm({ ...queryForm, category: e.target.value as MemberQueryCategory })}>
                <option>Workout Clarification</option><option>Fitness Progress Concern</option><option>Exercise Technique</option><option>Attendance Issue</option><option>Training Schedule</option><option>Recovery Concern</option><option>Other</option>
              </select>
            </Field>
            <Field label="Priority">
              <select className={selectCls} value={queryForm.priority} onChange={(e) => setQueryForm({ ...queryForm, priority: e.target.value as MemberQueryRecord['priority'] })}>
                <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
              </select>
            </Field>
          </div>
          <Field label="Title"><input required className={inputCls} value={queryForm.title} onChange={(e) => setQueryForm({ ...queryForm, title: e.target.value })} /></Field>
          <Field label="Description"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={queryForm.description} onChange={(e) => setQueryForm({ ...queryForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setQueryOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Submit Query</button></div>
        </form>
      </Modal>

      {/* Modals */}
      <Modal open={goalOpen} title="Add Fitness Goal" onClose={() => setGoalOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={(e) => { e.preventDefault(); saveMemberGoal({ memberId: member.id, trainerId, branchId, category: goalForm.category, name: goalForm.name, startValue: Number(goalForm.startValue) || 0, currentValue: Number(goalForm.currentValue) || 0, targetValue: Number(goalForm.targetValue) || 1, unit: goalForm.unit, targetDate: goalForm.targetDate, status: 'On Track', notes: goalForm.notes }); setGoalOpen(false); }} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category"><select className={selectCls} value={goalForm.category} onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value as MemberGoalRecord['category'] })}>{GOAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Goal Name"><input required className={inputCls} value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} /></Field>
            <Field label="Start"><input type="number" step="0.1" className={inputCls} value={goalForm.startValue} onChange={(e) => setGoalForm({ ...goalForm, startValue: e.target.value })} /></Field>
            <Field label="Current"><input type="number" step="0.1" className={inputCls} value={goalForm.currentValue} onChange={(e) => setGoalForm({ ...goalForm, currentValue: e.target.value })} /></Field>
            <Field label="Target"><input type="number" step="0.1" className={inputCls} value={goalForm.targetValue} onChange={(e) => setGoalForm({ ...goalForm, targetValue: e.target.value })} /></Field>
            <Field label="Unit"><input className={inputCls} value={goalForm.unit} onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })} /></Field>
          </div>
          <Field label="Target Date"><input type="date" className={inputCls} value={goalForm.targetDate} onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setGoalOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Goal</button></div>
        </form>
      </Modal>

      <Modal open={recOpen} title="Log Rest & Recovery" onClose={() => setRecOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); addRecoveryRecord({ memberId: member.id, trainerId, branchId, date: todayIso(), restDaysPerWeek: Number(recForm.restDaysPerWeek) || 2, trainingFrequency: Number(recForm.trainingFrequency) || 4, avgDurationMin: Number(recForm.avgDurationMin) || 60, fatigueLevel: Number(recForm.fatigueLevel) as 1|2|3|4|5, notes: recForm.notes, recommendations: recForm.recommendations }); setRecOpen(false); }} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Rest Days"><input type="number" min={0} max={7} className={inputCls} value={recForm.restDaysPerWeek} onChange={(e) => setRecForm({ ...recForm, restDaysPerWeek: e.target.value })} /></Field>
            <Field label="Train Days"><input type="number" min={1} max={7} className={inputCls} value={recForm.trainingFrequency} onChange={(e) => setRecForm({ ...recForm, trainingFrequency: e.target.value })} /></Field>
            <Field label="Fatigue (1-5)"><select className={selectCls} value={recForm.fatigueLevel} onChange={(e) => setRecForm({ ...recForm, fatigueLevel: e.target.value as '1'|'2'|'3'|'4'|'5' })}>{['1','2','3','4','5'].map((v) => <option key={v}>{v}</option>)}</select></Field>
          </div>
          <Field label="Observations"><textarea required rows={2} className={`${inputCls} h-auto py-3`} value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} /></Field>
          <Field label="Coaching Recommendation"><input className={inputCls} value={recForm.recommendations} onChange={(e) => setRecForm({ ...recForm, recommendations: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setRecOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Recovery</button></div>
        </form>
      </Modal>

      <Modal open={noteOpen} title="Add Restricted Training Note" subtitle="Not a medical diagnosis. Visible only to assigned trainer & authorised admins." onClose={() => setNoteOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveMemberTrainingNote({ memberId: member.id, branchId, category: noteForm.category, content: noteForm.content, createdBy: trainer?.name ?? 'Coach', updatedBy: trainer?.name ?? 'Coach' }); setNoteOpen(false); setNoteForm({ category: 'Limitation', content: '' }); }} className="space-y-4">
          <Field label="Category">
            <select className={selectCls} value={noteForm.category} onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value as MemberTrainingNoteRecord['category'] })}>
              <option>Restriction</option><option>Injury</option><option>Limitation</option><option>Emergency Contact</option><option>Training Instruction</option>
            </select>
          </Field>
          <Field label="Note Details"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setNoteOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Note</button></div>
        </form>
      </Modal>

      <Modal open={asmOpen} title="Record Fitness Assessment" onClose={() => setAsmOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={(e) => { e.preventDefault(); addFitnessAssessment({ trainerId, memberId: member.id, branchId, date: todayIso(), heightCm: Number(asmForm.heightCm) || 175, weightKg: Number(asmForm.weightKg) || member.weightKg, fitnessGoal: member.fitnessGoal, experience: asmForm.experience, activityLevel: asmForm.activityLevel, measurements: { chest: Number(asmForm.chest) || 0, waist: Number(asmForm.waist) || 0, hips: Number(asmForm.hips) || 0, leftArm: Number(asmForm.rightArm) || 0, rightArm: Number(asmForm.rightArm) || 0, leftThigh: Number(asmForm.rightThigh) || 0, rightThigh: Number(asmForm.rightThigh) || 0 }, notes: asmForm.notes }); setAsmOpen(false); }} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label="Height (cm)"><input type="number" className={inputCls} value={asmForm.heightCm} onChange={(e) => setAsmForm({ ...asmForm, heightCm: e.target.value })} /></Field>
            <Field label="Weight (kg)"><input type="number" step="0.1" className={inputCls} value={asmForm.weightKg} onChange={(e) => setAsmForm({ ...asmForm, weightKg: e.target.value })} /></Field>
            <Field label="Waist (cm)"><input type="number" step="0.1" className={inputCls} value={asmForm.waist} onChange={(e) => setAsmForm({ ...asmForm, waist: e.target.value })} /></Field>
            <Field label="Chest (cm)"><input type="number" step="0.1" className={inputCls} value={asmForm.chest} onChange={(e) => setAsmForm({ ...asmForm, chest: e.target.value })} /></Field>
            <Field label="Arm (cm)"><input type="number" step="0.1" className={inputCls} value={asmForm.rightArm} onChange={(e) => setAsmForm({ ...asmForm, rightArm: e.target.value })} /></Field>
            <Field label="Thigh (cm)"><input type="number" step="0.1" className={inputCls} value={asmForm.rightThigh} onChange={(e) => setAsmForm({ ...asmForm, rightThigh: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><textarea rows={2} className={`${inputCls} h-auto py-3`} value={asmForm.notes} onChange={(e) => setAsmForm({ ...asmForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setAsmOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Assessment</button></div>
        </form>
      </Modal>

      <Modal open={liftOpen} title="Log Exercise Progress / PR" onClose={() => setLiftOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); addExercisePerformance({ trainerId, memberId: member.id, branchId, date: todayIso(), exerciseName: liftForm.exerciseName, weightKg: Number(liftForm.weightKg) || 0, sets: Number(liftForm.sets) || 3, reps: liftForm.reps, restSec: 90, completed: true }); setLiftOpen(false); }} className="space-y-4">
          <Field label="Exercise"><input required className={inputCls} value={liftForm.exerciseName} onChange={(e) => setLiftForm({ ...liftForm, exerciseName: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Weight (kg)"><input type="number" step="0.5" required className={inputCls} value={liftForm.weightKg} onChange={(e) => setLiftForm({ ...liftForm, weightKg: e.target.value })} /></Field>
            <Field label="Sets"><input type="number" required className={inputCls} value={liftForm.sets} onChange={(e) => setLiftForm({ ...liftForm, sets: e.target.value })} /></Field>
            <Field label="Reps"><input required className={inputCls} value={liftForm.reps} onChange={(e) => setLiftForm({ ...liftForm, reps: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setLiftOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Progress</button></div>
        </form>
      </Modal>

      <Modal open={fuOpen} title="Add Follow-up Reminder" onClose={() => setFuOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); saveFollowUp({ trainerId, branchId, memberId: member.id, reason: fuForm.reason, note: fuForm.note, dueDate: fuForm.dueDate, status: 'Pending' }); setFuOpen(false); }} className="space-y-4">
          <Field label="Reason"><input required className={inputCls} value={fuForm.reason} onChange={(e) => setFuForm({ ...fuForm, reason: e.target.value })} /></Field>
          <Field label="Due Date"><input type="date" required className={inputCls} value={fuForm.dueDate} onChange={(e) => setFuForm({ ...fuForm, dueDate: e.target.value })} /></Field>
          <Field label="Note"><textarea rows={3} required className={`${inputCls} h-auto py-3`} value={fuForm.note} onChange={(e) => setFuForm({ ...fuForm, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setFuOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Follow-up</button></div>
        </form>
      </Modal>
    </div>
  );
}
