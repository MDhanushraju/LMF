import { useState } from 'react';
import { CheckCircle2, Calendar, ShieldAlert, Plus } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, todayIso } from '../../utils';
import { ActivityHeatmap } from '../../components/ActivityHeatmap';
import { Field, KpiCard, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function MemberAttendance() {
  const { db, submitAttendanceCorrection } = useGms();
  const { member, memberId, branch, myAttendance } = useMemberScope();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ date: todayIso(), claimedTime: '06:30 AM', reason: '' });

  const today = todayIso();
  const monthVisits = myAttendance.filter((a) => a.date.startsWith(today.slice(0, 7))).length;
  const lastVisit = myAttendance[0]?.date ?? member?.lastVisitDate;
  const myCorrections = (db.attendanceCorrections ?? []).filter((c) => c.memberId === memberId);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Verified Check-ins"
        title="Attendance"
        subtitle="Biometric attendance records are read-only. If a check-in is missing, submit a correction request for Vice Admin review."
        actions={<button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Request Correction</button>}
      />

      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-[#E32636] shrink-0" />
        Biometric-ready integration: raw fingerprint templates are never stored or exposed in the member portal.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Visits" value={member?.totalVisits ?? myAttendance.length} sub="All-time recorded" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiCard label="This Month" value={monthVisits} sub={today.slice(0, 7)} icon={<Calendar className="h-5 w-5" />} />
        <KpiCard label="Last Visit" value={lastVisit ? formatDateDMY(lastVisit) : '—'} sub={branch?.name ?? 'Club'} icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      <ActivityHeatmap events={myAttendance} lockedBranchId={member?.branchId} title="My Activity Calendar" />

      <SectionCard title="Verified Attendance History" padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[660px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Check-in</th>
                <th className={tableThCls}>Branch</th>
                <th className={tableThCls}>Method</th>
                <th className={tableThCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {myAttendance.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-[#8E8E93]">No attendance check-ins recorded yet.</td></tr>
              ) : myAttendance.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.025]">
                  <td className={`${tableTdCls} font-semibold text-white tabular-nums`}>{formatDateDMY(a.date)}</td>
                  <td className={`${tableTdCls} tabular-nums`}>{a.checkInTime}</td>
                  <td className={tableTdCls}>{db.branches.find((b) => b.id === a.branchId)?.name ?? a.branchId}</td>
                  <td className={`${tableTdCls} text-[#A0A0A0]`}>{a.device}</td>
                  <td className={tableTdCls}><StatusBadge label={a.verificationStatus} tone={a.verificationStatus === 'Verified' ? 'green' : 'amber'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {myCorrections.length > 0 && (
        <SectionCard title="My Correction Requests">
          <div className="space-y-2.5">
            {myCorrections.map((c) => (
              <div key={c.id} className="gms-well rounded-xl p-3.5 flex justify-between items-center gap-3">
                <div>
                  <div className="font-semibold text-white">{formatDateDMY(c.date)} at {c.claimedTime}</div>
                  <div className="text-[12.5px] text-[#A0A0A0]">{c.reason}</div>
                </div>
                <StatusBadge label={c.status} tone={c.status === 'Approved' ? 'green' : c.status === 'Rejected' ? 'red' : 'amber'} />
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <Modal open={open} title="Request Attendance Correction" subtitle="Routed to branch Vice Admin — verified records are never overwritten by members." onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!member) return;
            submitAttendanceCorrection({ memberId, branchId: member.branchId, date: form.date, claimedTime: form.claimedTime, reason: form.reason });
            setOpen(false);
            setForm({ date: todayIso(), claimedTime: '06:30 AM', reason: '' });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Check-in Time"><input required className={inputCls} value={form.claimedTime} onChange={(e) => setForm({ ...form, claimedTime: e.target.value })} /></Field>
          </div>
          <Field label="Reason"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Submit Request</button></div>
        </form>
      </Modal>
    </div>
  );
}
