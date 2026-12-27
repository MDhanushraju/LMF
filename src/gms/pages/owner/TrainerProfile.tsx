import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Users,
  IndianRupee,
  Star,
  Activity,
  ArrowUpRight,
  Award,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useGms } from '../../GmsContext';
import { formatDateDMY, formatINR } from '../../utils';
import { SectionCard, StatusBadge, btnSecondaryCls } from '../../components/UiPrimitives';
import { ActivityHeatmap } from '../../components/ActivityHeatmap';
import { useBranchScope } from '../../hooks/useBranchScope';

export function TrainerProfile() {
  const { id } = useParams();
  const { db, verifyTrainerCertification } = useGms();
  const { user } = useAuth();
  const { lockedBranchId, isOwner } = useBranchScope();
  const basePath = isOwner ? '/owner' : '/admin';

  const trainer = db.trainers.find((t) => t.id === id);
  if (!trainer) {
    return (
      <div className="gms-card rounded-2xl p-12 text-center space-y-4">
        <h2 className="text-2xl font-semibold text-white">Trainer Not Found</h2>
        <Link to={`${basePath}/trainers`} className={btnSecondaryCls}>
          Back to Trainers
        </Link>
      </div>
    );
  }

  const branch = db.branches.find((b) => b.id === trainer.branchId);
  const assignedMembers = db.members.filter((m) => m.assignedTrainerId === trainer.id);
  const salaryRecords = db.salaries.filter((s) => s.trainerId === trainer.id);
  const trainerEvents = (db.trainerAttendance ?? []).filter((a) => a.trainerId === trainer.id);

  return (
    <div className="space-y-6">
      <Link
        to={`${basePath}/trainers`}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8E8E93] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Trainer Roster
      </Link>

      {/* Executive Trainer Hero */}
      <div className="gms-card rounded-2xl overflow-hidden">
        <div
          className="h-24 w-full relative"
          style={{
            background:
              'linear-gradient(120deg, rgba(227,38,54,0.22) 0%, rgba(28,28,30,0.92) 55%, rgba(17,17,19,1) 100%)',
          }}
        >
          <div className="absolute right-6 top-5 hidden sm:flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-[11px] font-mono text-white/80">
              {trainer.id}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-[11px] font-medium text-white/80">
              {branch?.name}
            </span>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-10 relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] border-4 border-[#1C1C1E] flex items-center justify-center text-2xl font-bold text-white shrink-0 shadow-lg">
              {trainer.initials}
            </div>
            <div className="pb-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-[1.75rem] sm:text-[2.1rem] font-semibold tracking-[-0.03em] text-white leading-none">
                  {trainer.name}
                </h1>
                <StatusBadge
                  label={trainer.status}
                  tone={
                    trainer.status === 'Active'
                      ? 'green'
                      : trainer.status === 'On Leave'
                      ? 'amber'
                      : 'grey'
                  }
                />
              </div>
              <div className="mt-1.5 text-[14px] font-medium text-[#E32636]">
                {trainer.specialization}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#A0A0A0]">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#E32636]" />
                  {trainer.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#E32636]" />
                  {trainer.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#E32636]" />
                  {branch?.name}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="gms-well px-4 py-3 rounded-xl">
              <div className="text-[11px] text-[#7F7F87] inline-flex items-center gap-1">
                <Users className="h-3 w-3" /> Assigned
              </div>
              <div className="text-[19px] font-semibold text-white tabular-nums mt-0.5">
                {assignedMembers.length}
              </div>
            </div>
            <div className="gms-well px-4 py-3 rounded-xl">
              <div className="text-[11px] text-[#7F7F87] inline-flex items-center gap-1">
                <Activity className="h-3 w-3" /> Attendance
              </div>
              <div className="text-[19px] font-semibold text-emerald-400 tabular-nums mt-0.5">
                {trainer.attendanceRate}%
              </div>
            </div>
            <div className="gms-well px-4 py-3 rounded-xl">
              <div className="text-[11px] text-[#7F7F87] inline-flex items-center gap-1">
                <Star className="h-3 w-3" /> Rating
              </div>
              <div className="text-[19px] font-semibold text-amber-300 tabular-nums mt-0.5">
                {trainer.rating}
              </div>
            </div>
            <div className="gms-well px-4 py-3 rounded-xl">
              <div className="text-[11px] text-[#7F7F87] inline-flex items-center gap-1">
                <IndianRupee className="h-3 w-3" /> Salary
              </div>
              <div className="text-[17px] font-semibold text-white tabular-nums mt-0.5">
                {formatINR(trainer.monthlySalary)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* GitHub-Style Trainer Activity Contribution Heatmap */}
      <ActivityHeatmap
        events={trainerEvents}
        title="Trainer Activity Heatmap"
        subtitle={`${trainer.name} · Shift attendance across Kammanahalli & HRBR Layout`}
        lockedBranchId={lockedBranchId}
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard className="lg:col-span-5" title="Coach Information">
          <div className="space-y-3">
            {[
              ['Trainer ID', trainer.id],
              ['Branch', branch?.name ?? trainer.branchId],
              ['Date of Birth', formatDateDMY(trainer.dob)],
              ['Joining Date', formatDateDMY(trainer.joiningDate)],
              ['Specialization', trainer.specialization],
              ['Employment Status', trainer.status],
            ].map(([k, v]) => (
              <div key={k} className="gms-well px-4 py-3 rounded-xl flex items-center justify-between gap-3">
                <span className="text-[12.5px] text-[#8E8E93]">{k}</span>
                <span className="text-[13.5px] font-medium text-white text-right">{v}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="lg:col-span-7 space-y-5">
          <SectionCard
            title="Assigned Members"
            subtitle={`${assignedMembers.length} active coaching ${assignedMembers.length === 1 ? 'assignment' : 'assignments'}`}
            padded={false}
          >
            <div className="divide-y divide-white/[0.05]">
              {assignedMembers.length === 0 ? (
                <div className="p-6 text-sm text-[#7F7F87]">No members assigned yet.</div>
              ) : (
                assignedMembers.map((m) => (
                  <Link
                    key={m.id}
                    to={`${basePath}/members/${m.id}`}
                    className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                        {m.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-medium text-white truncate">{m.fullName}</div>
                        <div className="text-[12px] text-[#8E8E93]">
                          {m.id} · {m.fitnessGoal}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#E32636] shrink-0">
                      Profile <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Payroll History"
            subtitle="Recent salary disbursements"
            action={
              <Link to={`${basePath}/salaries`} className="text-[12.5px] font-medium text-[#E32636] hover:underline">
                Manage Payroll
              </Link>
            }
            padded={false}
          >
            <div className="divide-y divide-white/[0.05]">
              {salaryRecords.length === 0 ? (
                <div className="p-6 text-sm text-[#7F7F87]">No salary records found.</div>
              ) : (
                salaryRecords.map((s) => (
                  <div key={s.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-[#7F7F87]" />
                      <div>
                        <div className="text-[14px] font-medium text-white">{s.month}</div>
                        <div className="text-[12px] text-[#8E8E93]">
                          {s.paymentDate ? `Paid ${formatDateDMY(s.paymentDate)}` : 'Pending disbursement'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[14.5px] font-semibold text-white tabular-nums">
                        {formatINR(s.paidAmount)}
                      </span>
                      <StatusBadge
                        label={s.status}
                        tone={s.status === 'Paid' ? 'green' : s.status === 'Partial' ? 'amber' : 'red'}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* Admin/Owner Certification Verification Panel */}
      <SectionCard title="Certifications & Credentials" subtitle="Verify or reject trainer-submitted certifications">
        {(db.trainerCertifications ?? []).filter((c) => c.trainerId === trainer.id).length === 0 ? (
          <div className="py-4 text-[14px] text-[#8E8E93]">No certifications submitted yet.</div>
        ) : (
          <div className="space-y-3">
            {(db.trainerCertifications ?? []).filter((c) => c.trainerId === trainer.id).map((c) => (
              <div key={c.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Award className="h-5 w-5 text-[#E32636] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">{c.title}</div>
                    <div className="text-[12.5px] text-[#8E8E93]">{c.issuer} · Issued {formatDateDMY(c.issueDate)}{c.expiryDate ? ` · Exp ${formatDateDMY(c.expiryDate)}` : ''}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge label={c.status} tone={c.status === 'Verified' ? 'green' : c.status === 'Rejected' || c.status === 'Expired' ? 'red' : 'amber'} />
                  {c.status === 'Pending Verification' && (
                    <>
                      <button type="button" onClick={() => verifyTrainerCertification(c.id, 'Verified', user?.name ?? 'Admin')} className="h-8 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><CheckCircle2 className="h-3.5 w-3.5" /> Verify</button>
                      <button type="button" onClick={() => verifyTrainerCertification(c.id, 'Rejected', user?.name ?? 'Admin')} className="h-8 px-2.5 rounded-lg bg-[#E32636]/15 border border-[#E32636]/35 text-[#ff6b78] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><XCircle className="h-3.5 w-3.5" /> Reject</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
