import { useState } from 'react';
import { Users, CheckCircle2, Dumbbell, ClipboardList, FileText, UsersRound, Star, Lock, Printer, MapPin, Award, Plus } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, formatINR } from '../../utils';
import { Field, KpiCard, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function TrainerPerformance() {
  const { db } = useGms();
  const { trainerId, trainer, myMembers } = useTrainerScope();
  const completed = (db.trainingSessions ?? []).filter((s) => s.trainerId === trainerId && s.status === 'Completed').length;
  const cancelled = (db.trainingSessions ?? []).filter((s) => s.trainerId === trainerId && s.status === 'Cancelled').length;
  const groups = (db.groupSessions ?? []).filter((g) => g.trainerId === trainerId).length;
  const plans = db.workoutPlans.filter((w) => w.trainerId === trainerId && !w.isTemplate).length;
  const assessments = (db.fitnessAssessments ?? []).filter((a) => a.trainerId === trainerId).length;
  const reports = (db.progressReports ?? []).filter((r) => r.trainerId === trainerId).length;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Coaching Activity"
        title="My Performance"
        subtitle="Measured by coaching consistency, member engagement, plans, assessments, and feedback — never solely by member weight loss."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Assigned Members" value={myMembers.length} sub={`${myMembers.filter((m) => m.status === 'Active').length} active`} icon={<Users className="h-5 w-5" />} />
        <KpiCard label="Sessions Completed" value={completed} sub={`${cancelled} cancelled`} icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiCard label="Group Sessions" value={groups} sub="Small-group classes" icon={<UsersRound className="h-5 w-5" />} />
        <KpiCard label="Trainer Rating" value={`${trainer?.rating ?? 4.8} / 5`} sub="Member feedback" icon={<Star className="h-5 w-5" />} />
        <KpiCard label="Plans Created" value={plans} sub="Active member splits" icon={<Dumbbell className="h-5 w-5" />} />
        <KpiCard label="Assessments Done" value={assessments} sub="Intake & check-ins" icon={<ClipboardList className="h-5 w-5" />} />
        <KpiCard label="Progress Reports" value={reports} sub="Approved reports" icon={<FileText className="h-5 w-5" />} />
        <KpiCard label="Attendance Rate" value={`${trainer?.attendanceRate ?? 96}%`} sub="Personal consistency" icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>
    </div>
  );
}

export function TrainerPayments() {
  const { db } = useGms();
  const { trainerId, trainer } = useTrainerScope();
  const salaries = db.salaries.filter((s) => s.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Read-Only Payroll"
        title="My Payments & Salary"
        subtitle="View your salary slips and payment history. Salary details cannot be edited or recorded by trainers."
        actions={<StatusBadge label="Read-Only" tone="blue" />}
      />
      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#E32636] shrink-0" />
        Monthly base salary: <strong className="text-white">{formatINR(trainer?.monthlySalary ?? 0)}</strong>. Contact your branch Vice Admin for payroll queries.
      </div>
      <SectionCard title="Salary History" padded={false} action={<button type="button" onClick={() => window.print()} className={btnSecondaryCls}><Printer className="h-4 w-4" /> Print Slip</button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[720px]">
            <thead>
              <tr>
                <th className={tableThCls}>Month</th>
                <th className={`${tableThCls} text-right`}>Base Salary</th>
                <th className={`${tableThCls} text-right`}>Paid</th>
                <th className={`${tableThCls} text-right`}>Pending</th>
                <th className={tableThCls}>Paid Date</th>
                <th className={tableThCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {salaries.map((s) => (
                <tr key={s.id}>
                  <td className={`${tableTdCls} font-semibold text-white`}>{s.month}</td>
                  <td className={`${tableTdCls} text-right tabular-nums`}>{formatINR(s.monthlySalary)}</td>
                  <td className={`${tableTdCls} text-right text-emerald-400 font-semibold tabular-nums`}>{formatINR(s.paidAmount)}</td>
                  <td className={`${tableTdCls} text-right text-[#ff6b78] font-semibold tabular-nums`}>{formatINR(s.pendingAmount)}</td>
                  <td className={tableTdCls}>{s.paymentDate ? formatDateDMY(s.paymentDate) : '—'}</td>
                  <td className={tableTdCls}><StatusBadge label={s.status} tone={s.status === 'Paid' ? 'green' : 'amber'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export function TrainerSelfProfile() {
  const { db, updateTrainer, addTrainerCertification } = useGms();
  const { trainer, branch, trainerId } = useTrainerScope();
  const [phone, setPhone] = useState(trainer?.phone ?? '');
  const [saved, setSaved] = useState(false);
  const [certForm, setCertForm] = useState({ title: '', issuer: '', issueDate: '', expiryDate: '', documentName: '' });
  const [showCertForm, setShowCertForm] = useState(false);

  const certs = (db.trainerCertifications ?? []).filter((c) => c.trainerId === trainerId);
  const certTone = (s: string) => (s === 'Verified' ? 'green' : s === 'Rejected' || s === 'Expired' ? 'red' : 'amber');

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <PageHeader eyebrow="Account & Credentials" title="My Profile" subtitle="Update permitted contact info and submit certifications for administrator verification." />
      <SectionCard>
        <div className="flex items-center gap-4 pb-6 border-b border-white/[0.07]">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-xl font-bold text-white">{trainer?.initials ?? 'TR'}</div>
          <div>
            <h2 className="text-[22px] font-bold text-white">{trainer?.name}</h2>
            <div className="text-[14px] text-[#E32636] font-medium">{trainer?.specialization} · {trainer?.id}</div>
            <div className="text-[13px] text-[#8E8E93] inline-flex items-center gap-1 mt-1"><MapPin className="h-3.5 w-3.5" /> {branch?.name}</div>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (trainer) updateTrainer(trainer.id, { phone }); setSaved(true); window.setTimeout(() => setSaved(false), 2500); }} className="pt-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Assigned Branch (Locked)"><input disabled className={`${inputCls} opacity-60`} value={branch?.name ?? ''} /></Field>
            <Field label="Employment Status (Locked)"><input disabled className={`${inputCls} opacity-60`} value={trainer?.status ?? 'Active'} /></Field>
            <Field label="Email (Locked)"><input disabled className={`${inputCls} opacity-60`} value={trainer?.email ?? ''} /></Field>
            <Field label="Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className={btnPrimaryCls}>Save Contact Phone</button>
            {saved && <span className="text-[13.5px] text-emerald-400">Saved!</span>}
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Certifications & Qualifications"
        subtitle="Trainers cannot self-verify credentials — Owner or Vice Admin reviews each submission."
        action={<button type="button" onClick={() => setShowCertForm((v) => !v)} className={btnSecondaryCls}><Plus className="h-4 w-4" /> Add Certification</button>}
      >
        {showCertForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTrainerCertification({ trainerId, ...certForm });
              setShowCertForm(false);
              setCertForm({ title: '', issuer: '', issueDate: '', expiryDate: '', documentName: '' });
            }}
            className="gms-well rounded-xl p-4 mb-4 space-y-3"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Certification Title"><input required className={inputCls} value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} /></Field>
              <Field label="Issuing Organization"><input required className={inputCls} value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} /></Field>
              <Field label="Issue Date"><input type="date" required className={inputCls} value={certForm.issueDate} onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })} /></Field>
              <Field label="Expiry Date (Optional)"><input type="date" className={inputCls} value={certForm.expiryDate} onChange={(e) => setCertForm({ ...certForm, expiryDate: e.target.value })} /></Field>
            </div>
            <button type="submit" className={btnPrimaryCls}>Submit for Verification</button>
          </form>
        )}
        <div className="space-y-3">
          {certs.length === 0 ? (
            <div className="py-6 text-center text-[#8E8E93]">No certifications added yet.</div>
          ) : certs.map((c) => (
            <div key={c.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Award className="h-5 w-5 text-[#E32636] mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-white">{c.title}</div>
                  <div className="text-[12.5px] text-[#8E8E93]">
                    {c.issuer} · Issued {formatDateDMY(c.issueDate)}{c.expiryDate ? ` · Exp ${formatDateDMY(c.expiryDate)}` : ''}
                  </div>
                </div>
              </div>
              <StatusBadge label={c.status} tone={certTone(c.status)} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function TrainerSettings() {
  const [prefs, setPrefs] = useState({ sessionAlerts: true, followUpReminders: true, leaveUpdates: true });
  return (
    <div className="space-y-6 w-full max-w-3xl">
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="Manage your personal coaching notification preferences." />
      <SectionCard title="Notifications">
        <div className="space-y-3">
          {([
            ['sessionAlerts', 'New session & cancellation alerts'],
            ['followUpReminders', 'Member follow-up reminders'],
            ['leaveUpdates', 'Leave approval updates'],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-center justify-between p-4 rounded-xl gms-well cursor-pointer">
              <span className="text-[14.5px] text-white">{label}</span>
              <input type="checkbox" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="h-4.5 w-4.5 accent-[#E32636]" />
            </label>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
