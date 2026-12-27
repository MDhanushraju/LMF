import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Award, Wallet, Settings, MapPin, Plus, Lock, Printer } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, formatINR } from '../../utils';
import { Field, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';
import { RoleProfileCard } from '@/animations/MotionPrimitives';

type AccountTab = 'profile' | 'certifications' | 'payments' | 'settings';
const VALID_TABS: AccountTab[] = ['profile', 'certifications', 'payments', 'settings'];

export function TrainerAccountPage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as AccountTab | null;
  const tab: AccountTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'profile';

  const { db, updateTrainer, addTrainerCertification } = useGms();
  const { user } = useAuth();
  const { trainer, branch, trainerId } = useTrainerScope();

  const [phone, setPhone] = useState(trainer?.phone ?? '');
  const [bio, setBio] = useState('Certified strength & conditioning coach dedicated to sustainable progression.');
  const [saved, setSaved] = useState(false);

  const [certForm, setCertForm] = useState({ title: '', issuer: '', issueDate: '', expiryDate: '', documentName: '' });
  const [showCertForm, setShowCertForm] = useState(false);

  const [prefs, setPrefs] = useState({ sessionAlerts: true, followUpReminders: true, leaveUpdates: true });

  const setTab = (next: AccountTab) => {
    setParams(next === 'profile' ? {} : { tab: next }, { replace: true });
  };

  const certs = (db.trainerCertifications ?? []).filter((c) => c.trainerId === trainerId);
  const certTone = (s: string) => (s === 'Verified' ? 'green' : s === 'Rejected' || s === 'Expired' ? 'red' : 'amber');
  const salaries = db.salaries.filter((s) => s.trainerId === trainerId);
  const sched = (db.trainerSchedules ?? []).find((s) => s.trainerId === trainerId);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Trainer Account"
        title="My Account"
        subtitle="Manage permitted contact info, submit credentials for verification, review read-only salary history, and adjust preferences."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<AccountTab>
          layoutId="trainer-account-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Profile', value: 'profile', icon: <User className="h-4 w-4" /> },
            { label: 'Certifications', value: 'certifications', icon: <Award className="h-4 w-4" /> },
            { label: 'My Payments', value: 'payments', icon: <Wallet className="h-4 w-4" /> },
            { label: 'Settings', value: 'settings', icon: <Settings className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'profile' && (
        <RoleProfileCard role="trainer">
        <SectionCard>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.07]">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-xl font-bold text-white">{trainer?.initials ?? 'TR'}</div>
              <div>
                <h2 className="text-[22px] font-bold text-white">{trainer?.name}</h2>
                <div className="text-[14px] text-[#E32636] font-medium">{trainer?.specialization} · {trainer?.id}</div>
                <div className="text-[13px] text-[#8E8E93] inline-flex items-center gap-1.5 mt-1">
                  <MapPin className="h-3.5 w-3.5" /> {branch?.name} · Joined {trainer?.joiningDate ? formatDateDMY(trainer.joiningDate) : '—'}
                </div>
              </div>
            </div>
            <StatusBadge label={trainer?.status ?? 'Active'} tone="green" />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (trainer) updateTrainer(trainer.id, { phone }); setSaved(true); window.setTimeout(() => setSaved(false), 2500); }} className="pt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Assigned Branch (Locked)"><input disabled className={`${inputCls} opacity-60`} value={branch?.name ?? ''} /></Field>
              <Field label="Specialisation (Admin Managed)"><input disabled className={`${inputCls} opacity-60`} value={trainer?.specialization ?? ''} /></Field>
              <Field label="Working Hours (Locked)"><input disabled className={`${inputCls} opacity-60`} value={sched ? `${sched.startHour} – ${sched.endHour}` : '06:00 – 20:00'} /></Field>
              <Field label="Email (Locked)"><input disabled className={`${inputCls} opacity-60`} value={trainer?.email ?? ''} /></Field>
              <Field label="Contact Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              <Field label="Availability Status"><input disabled className={`${inputCls} opacity-60`} value={trainer?.availabilityStatus ?? 'Available'} /></Field>
            </div>
            <Field label="Professional Biography"><textarea rows={3} className={`${inputCls} h-auto py-3`} value={bio} onChange={(e) => setBio(e.target.value)} /></Field>
            <div className="flex items-center gap-3">
              <button type="submit" className={btnPrimaryCls}>Save Contact Details</button>
              {saved && <span className="text-[13.5px] text-emerald-400">Saved!</span>}
            </div>
          </form>
        </SectionCard>
        </RoleProfileCard>
      )}

      {tab === 'certifications' && (
        <SectionCard
          title="Certifications & Qualifications"
          subtitle="Trainers cannot self-verify credentials — Owner or authorised Vice Admin reviews each submission."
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
      )}

      {tab === 'payments' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-[#E32636] shrink-0" /> Monthly base salary: <strong className="text-white">{formatINR(trainer?.monthlySalary ?? 0)}</strong>. Read-only payroll view.</span>
            <StatusBadge label="Read-Only" tone="blue" />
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
      )}

      {tab === 'settings' && (
        <div className="space-y-5 max-w-3xl">
          <SectionCard title="Notification Preferences">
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
          <SectionCard title="Session & Role Security">
            <div className="text-[13.5px] text-[#A0A0A0] space-y-1.5">
              <div>Signed in as <strong className="text-white">{user?.email}</strong> · Role: <strong className="text-[#E32636] uppercase">{user?.role}</strong></div>
              <div>Branch, role, salary, and permissions can only be changed by the Owner or authorised administrators.</div>
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}
