import { useMemo, useState } from 'react';
import { Plus, Paperclip, UserCheck, CalendarOff } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { ApprovalRequestType } from '../../types';
import { formatDateTimeDMY, formatINR } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

const REQUEST_TYPES: ApprovalRequestType[] = [
  'Expense Over Limit',
  'Membership Discount',
  'Equipment Purchase',
  'Trainer Salary Change',
  'Branch Transfer',
  'Payment Reversal',
];

export function AdminApprovals() {
  const { db, submitApprovalRequest, reviewLeaveRequest, assignCoverageTrainer } = useGms();
  const [coverageMsg, setCoverageMsg] = useState<string | null>(null);
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';

  const branchLeaves = useMemo(
    () => (db.trainerLeaves ?? []).filter((l) => l.branchId === branchId),
    [db.trainerLeaves, branchId]
  );
  const branchCoverages = useMemo(
    () => (db.trainerCoverages ?? []).filter((c) => c.branchId === branchId),
    [db.trainerCoverages, branchId]
  );
  const getSuggestedTrainers = (originalId: string) =>
    db.trainers
      .filter((t) => t.id !== originalId && t.status === 'Active')
      .map((t) => {
        const load = db.members.filter((m) => m.assignedTrainerId === t.id).length;
        const avail = t.availabilityStatus ?? 'Available';
        const score = (t.branchId === branchId ? 5 : 2) + (avail === 'Available' ? 3 : 0) - load * 0.4;
        return { trainer: t, load, avail, score };
      })
      .sort((a, b) => b.score - a.score);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'Equipment Purchase' as ApprovalRequestType,
    amount: '',
    description: '',
    attachmentName: '',
  });

  const rows = useMemo(
    () =>
      (db.approvalRequests ?? [])
        .filter((r) => r.branchId === branchId)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [db.approvalRequests, branchId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitApprovalRequest({
      type: form.type,
      branchId,
      requestedBy: user?.name ?? 'Vice Admin',
      requestedByRole: 'admin',
      amount: form.amount ? Number(form.amount) : undefined,
      description: form.description.trim(),
      attachmentName: form.attachmentName || undefined,
    });
    setModalOpen(false);
    setForm({ type: 'Equipment Purchase', amount: '', description: '', attachmentName: '' });
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Owner Escalations"
        title="Approval Requests"
        subtitle="Submit expenses above limit, special discounts, transfers, salary changes, or payment reversals. Pending requests are never treated as approved."
        actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> New Request</button>}
      />

      <SectionCard padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr>
                <th className={tableThCls}>Request</th>
                <th className={tableThCls}>Description</th>
                <th className={`${tableThCls} text-right`}>Amount</th>
                <th className={tableThCls}>Submitted</th>
                <th className={tableThCls}>Status</th>
                <th className={tableThCls}>Owner Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No approval requests submitted yet.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{r.type}</div>
                    <div className="text-[12px] font-mono text-[#8E8E93]">{r.id}</div>
                  </td>
                  <td className={`${tableTdCls} max-w-[300px]`}>
                    <div className="text-[#E4E4E7]">{r.description}</div>
                    {r.attachmentName && (
                      <div className="text-[12px] text-sky-300 inline-flex items-center gap-1 mt-0.5"><Paperclip className="h-3 w-3" /> {r.attachmentName}</div>
                    )}
                  </td>
                  <td className={`${tableTdCls} text-right font-semibold tabular-nums`}>{r.amount ? formatINR(r.amount) : '—'}</td>
                  <td className={`${tableTdCls} text-[13px] text-[#A0A0A0] whitespace-nowrap`}>{formatDateTimeDMY(r.submittedAt)}</td>
                  <td className={tableTdCls}>
                    <StatusBadge label={r.status} tone={r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'} />
                  </td>
                  <td className={`${tableTdCls} text-[13px] text-[#A0A0A0]`}>
                    {r.reviewedBy ? (
                      <>
                        <div className="text-white">{r.reviewedBy}</div>
                        {r.reviewNote && <div className="text-[12px] text-[#A0A0A0]">{r.reviewNote}</div>}
                      </>
                    ) : (
                      'Awaiting Owner'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Trainer Leave Approvals & Temporary Coverage Assignment */}
      <SectionCard
        title="Trainer Leave & Temporary Coverage"
        subtitle="Approving leave creates Coverage Required alerts. Suggestions never auto-assign — Vice Admin confirms every replacement."
        action={<CalendarOff className="h-4 w-4 text-[#E32636]" />}
      >
        {coverageMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-[13.5px] text-emerald-300">{coverageMsg}</div>
        )}
        <div className="space-y-4">
          {branchLeaves.map((lv) => (
            <div key={lv.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-white">{lv.trainerName} · {lv.startDate} → {lv.endDate}</div>
                <div className="text-[13px] text-[#A0A0A0]">{lv.reason}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={lv.status} tone={lv.status === 'Approved' ? 'green' : lv.status === 'Rejected' ? 'red' : 'amber'} />
                {lv.status === 'Pending' && (
                  <>
                    <button type="button" onClick={() => { reviewLeaveRequest(lv.id, 'Approved', user?.name ?? 'Vice Admin'); setCoverageMsg(`Approved ${lv.trainerName}'s leave and generated coverage requests.`); }} className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold cursor-pointer">Approve</button>
                    <button type="button" onClick={() => reviewLeaveRequest(lv.id, 'Rejected', user?.name ?? 'Vice Admin')} className="h-9 px-3 rounded-lg bg-[#E32636]/15 border border-[#E32636]/35 text-[#ff6b78] text-[12.5px] font-semibold cursor-pointer">Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}

          {branchCoverages.length > 0 && (
            <div className="pt-3 border-t border-white/[0.06] space-y-3">
              <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#E32636]">Coverage Assignments</div>
              {branchCoverages.map((cov) => {
                const mem = db.members.find((m) => m.id === cov.memberId);
                const orig = db.trainers.find((t) => t.id === cov.originalTrainerId);
                const suggestions = getSuggestedTrainers(cov.originalTrainerId);
                return (
                  <div key={cov.id} className="gms-well rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">{mem?.fullName ?? cov.memberId} <span className="text-[12.5px] text-[#8E8E93]">({cov.startDate} → {cov.endDate})</span></div>
                      <div className="text-[12.5px] text-[#A0A0A0]">Original Trainer: {orig?.name ?? cov.originalTrainerId} · {cov.reason}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={cov.status} tone={cov.status === 'Assigned' || cov.status === 'Completed' ? 'green' : 'amber'} />
                      {(cov.status === 'Coverage Required' || cov.status === 'Awaiting Assignment') && suggestions.slice(0, 2).map((s) => (
                        <button
                          key={s.trainer.id}
                          type="button"
                          onClick={() => {
                            const res = assignCoverageTrainer(cov.id, s.trainer.id, user?.name ?? 'Vice Admin');
                            setCoverageMsg(res.ok ? `Assigned ${s.trainer.name} to cover ${mem?.fullName ?? cov.memberId}.` : res.error ?? 'Failed.');
                          }}
                          className="h-9 px-3 rounded-lg bg-[#E32636]/15 hover:bg-[#E32636]/25 border border-[#E32636]/35 text-[#ff6b78] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Assign {s.trainer.name.split(' ')[0]} ({s.load}m · {s.avail})
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SectionCard>

      <Modal open={modalOpen} title="Submit Approval Request" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Request Type">
            <select className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ApprovalRequestType })}>
              {REQUEST_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Amount (₹, Optional)">
            <input type="number" min={0} className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label="Supporting Document (Optional)">
            <input type="file" className="w-full text-[13px] text-[#A0A0A0] pt-2" onChange={(e) => setForm({ ...form, attachmentName: e.target.files?.[0]?.name ?? '' })} />
          </Field>
          <Field label="Description / Justification">
            <textarea required rows={3} className={`${inputCls} h-auto py-3`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
