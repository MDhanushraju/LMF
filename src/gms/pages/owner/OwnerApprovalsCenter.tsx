import { useState } from 'react';
import { CheckCircle2, XCircle, ShieldCheck, ClipboardCheck, Target } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { formatDateDMY, formatDateTimeDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

type TabKind = 'approvals' | 'closings' | 'policies';

export function OwnerApprovalsCenter() {
  const { db, reviewApprovalRequest, acknowledgeDailyClosing, saveBranchTarget, updateApprovalPolicy } = useGms();
  const { user } = useAuth();
  const [tab, setTab] = useState<TabKind>('approvals');
  const [reviewTarget, setReviewTarget] = useState<{ id: string; decision: 'Approved' | 'Rejected' } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const policy = db.settings.policy ?? {
    maxDiscountPercent: 10,
    expenseApprovalLimit: 10000,
    equipmentPurchaseLimit: 50000,
    lowStockThreshold: 5,
  };
  const [policyForm, setPolicyForm] = useState({
    maxDiscountPercent: String(policy.maxDiscountPercent),
    expenseApprovalLimit: String(policy.expenseApprovalLimit),
    equipmentPurchaseLimit: String(policy.equipmentPurchaseLimit),
    lowStockThreshold: String(policy.lowStockThreshold),
  });

  const currentMonth = todayIso().slice(0, 7);
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const [targetEdits, setTargetEdits] = useState<Record<string, { newRegistrations: string; revenue: string; renewals: string; attendance: string }>>(() => {
    const map: Record<string, { newRegistrations: string; revenue: string; renewals: string; attendance: string }> = {};
    db.branches.forEach((b) => {
      const existing = (db.branchTargets ?? []).find((t) => t.branchId === b.id && t.month === currentMonth);
      map[b.id] = {
        newRegistrations: String(existing?.newRegistrations ?? 10),
        revenue: String(existing?.revenue ?? 35000),
        renewals: String(existing?.renewals ?? 5),
        attendance: String(existing?.attendance ?? 120),
      };
    });
    return map;
  });

  const showToast = (m: string) => { setToast(m); window.setTimeout(() => setToast(null), 3500); };

  const requests = [...(db.approvalRequests ?? [])].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const closings = [...(db.dailyClosings ?? [])].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const pendingCount = requests.filter((r) => r.status === 'Pending').length;

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-emerald-500/40 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow="Executive Control"
        title="Approvals, Closings & Targets"
        subtitle="Review Vice Admin approval requests, acknowledge daily closing reconciliations, and configure branch limits & monthly targets."
      />

      <SegmentedControl<TabKind>
        layoutId="owner-approvals-tab"
        value={tab}
        onChange={setTab}
        options={[
          { label: `Approvals (${pendingCount} pending)`, value: 'approvals', icon: <ShieldCheck className="h-4 w-4" /> },
          { label: `Daily Closings (${closings.length})`, value: 'closings', icon: <ClipboardCheck className="h-4 w-4" /> },
          { label: 'Policies & Targets', value: 'policies', icon: <Target className="h-4 w-4" /> },
        ]}
      />

      {tab === 'approvals' && (
        <SectionCard title="Vice Admin Approval Requests" padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[860px]">
              <thead>
                <tr>
                  <th className={tableThCls}>Request</th>
                  <th className={tableThCls}>Branch / Requester</th>
                  <th className={tableThCls}>Description</th>
                  <th className={`${tableThCls} text-right`}>Amount</th>
                  <th className={tableThCls}>Status</th>
                  <th className={`${tableThCls} text-right`}>Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {requests.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No approval requests submitted yet.</td></tr>
                ) : requests.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.025]">
                    <td className={tableTdCls}>
                      <div className="font-semibold text-white">{r.type}</div>
                      <div className="text-[12px] font-mono text-[#8E8E93]">{r.id} · {formatDateTimeDMY(r.submittedAt)}</div>
                    </td>
                    <td className={tableTdCls}>
                      <div className="text-white">{branchName(r.branchId)}</div>
                      <div className="text-[12px] text-[#8E8E93]">{r.requestedBy}</div>
                    </td>
                    <td className={`${tableTdCls} max-w-[280px] text-[#D4D4D8]`}>{r.description}</td>
                    <td className={`${tableTdCls} text-right font-semibold tabular-nums`}>{r.amount ? formatINR(r.amount) : '—'}</td>
                    <td className={tableTdCls}><StatusBadge label={r.status} tone={r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'} /></td>
                    <td className={`${tableTdCls} text-right whitespace-nowrap`}>
                      {r.status === 'Pending' ? (
                        <div className="inline-flex gap-2">
                          <button type="button" onClick={() => { setReviewTarget({ id: r.id, decision: 'Approved' }); setReviewNote(''); }} className="h-9 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button type="button" onClick={() => { setReviewTarget({ id: r.id, decision: 'Rejected' }); setReviewNote(''); }} className="h-9 px-3 rounded-lg bg-[#E32636]/15 hover:bg-[#E32636]/25 border border-[#E32636]/35 text-[#ff6b78] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[12.5px] text-[#8E8E93]">{r.reviewedBy}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === 'closings' && (
        <SectionCard title="Branch Daily Closing Reports" padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[860px]">
              <thead>
                <tr>
                  <th className={tableThCls}>Branch &amp; Date</th>
                  <th className={tableThCls}>Submitted By</th>
                  <th className={`${tableThCls} text-right`}>Recorded</th>
                  <th className={`${tableThCls} text-right`}>Counted</th>
                  <th className={`${tableThCls} text-right`}>Variance</th>
                  <th className={tableThCls}>Status</th>
                  <th className={`${tableThCls} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {closings.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.025]">
                    <td className={tableTdCls}>
                      <div className="font-semibold text-white">{branchName(c.branchId)} · {formatDateDMY(c.businessDate)}</div>
                      <div className="text-[12px] text-[#8E8E93]">{c.id} · Rev {c.revision}</div>
                    </td>
                    <td className={tableTdCls}>{c.submittedBy}</td>
                    <td className={`${tableTdCls} text-right tabular-nums`}>{formatINR(c.recordedCollections)}</td>
                    <td className={`${tableTdCls} text-right tabular-nums`}>{formatINR(c.actualCash + c.actualUpi + c.actualCard + c.actualTransfer + c.actualOther)}</td>
                    <td className={`${tableTdCls} text-right font-semibold tabular-nums ${c.discrepancy === 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {c.discrepancy === 0 ? '₹0' : formatINR(c.discrepancy)}
                    </td>
                    <td className={tableTdCls}><StatusBadge label={c.status} tone={c.status === 'Acknowledged' ? 'green' : 'amber'} /></td>
                    <td className={`${tableTdCls} text-right`}>
                      {c.status !== 'Acknowledged' ? (
                        <button
                          type="button"
                          onClick={() => {
                            acknowledgeDailyClosing(c.id, user?.name ?? 'Ajay Kumar');
                            showToast(`Acknowledged closing report ${c.id} — Vice Admin notified.`);
                          }}
                          className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold cursor-pointer"
                        >
                          Acknowledge
                        </button>
                      ) : (
                        <span className="text-[12.5px] text-[#8E8E93]">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {tab === 'policies' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Vice Admin Approval Policies" subtitle="Changes immediately govern all branch Vice Admins." className="xl:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateApprovalPolicy({
                  maxDiscountPercent: Math.max(0, Number(policyForm.maxDiscountPercent) || 0),
                  expenseApprovalLimit: Math.max(0, Number(policyForm.expenseApprovalLimit) || 0),
                  equipmentPurchaseLimit: Math.max(0, Number(policyForm.equipmentPurchaseLimit) || 0),
                  lowStockThreshold: Math.max(0, Number(policyForm.lowStockThreshold) || 0),
                });
                showToast('Approval thresholds updated.');
              }}
              className="space-y-4"
            >
              <Field label="Max Direct Discount (%)"><input type="number" min={0} max={100} className={inputCls} value={policyForm.maxDiscountPercent} onChange={(e) => setPolicyForm({ ...policyForm, maxDiscountPercent: e.target.value })} /></Field>
              <Field label="Direct Expense Approval Limit (₹)"><input type="number" min={0} className={inputCls} value={policyForm.expenseApprovalLimit} onChange={(e) => setPolicyForm({ ...policyForm, expenseApprovalLimit: e.target.value })} /></Field>
              <Field label="Equipment Purchase Limit (₹)"><input type="number" min={0} className={inputCls} value={policyForm.equipmentPurchaseLimit} onChange={(e) => setPolicyForm({ ...policyForm, equipmentPurchaseLimit: e.target.value })} /></Field>
              <Field label="Low-Stock Alert Threshold (units)"><input type="number" min={0} className={inputCls} value={policyForm.lowStockThreshold} onChange={(e) => setPolicyForm({ ...policyForm, lowStockThreshold: e.target.value })} /></Field>
              <button type="submit" className={`${btnPrimaryCls} w-full`}>Save Approval Policy</button>
            </form>
          </SectionCard>

          <SectionCard title={`Monthly Branch Targets (${currentMonth})`} subtitle="Trackable live on Vice Admin dashboards (read-only to branch admins)." className="xl:col-span-7">
            <div className="space-y-5">
              {db.branches.map((b) => {
                const ed = targetEdits[b.id] ?? { newRegistrations: '10', revenue: '35000', renewals: '5', attendance: '120' };
                return (
                  <form
                    key={b.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveBranchTarget({
                        branchId: b.id,
                        month: currentMonth,
                        newRegistrations: Math.max(0, Number(ed.newRegistrations) || 0),
                        revenue: Math.max(0, Number(ed.revenue) || 0),
                        renewals: Math.max(0, Number(ed.renewals) || 0),
                        attendance: Math.max(0, Number(ed.attendance) || 0),
                      });
                      showToast(`Updated ${currentMonth} targets for ${b.name}.`);
                    }}
                    className="p-4 rounded-xl gms-well space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-[16px] font-semibold text-white">{b.name} ({b.code})</div>
                      <button type="submit" className={btnSecondaryCls}>Save {b.name}</button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <Field label="Registrations"><input type="number" min={0} className={inputCls} value={ed.newRegistrations} onChange={(e) => setTargetEdits({ ...targetEdits, [b.id]: { ...ed, newRegistrations: e.target.value } })} /></Field>
                      <Field label="Revenue (₹)"><input type="number" min={0} className={inputCls} value={ed.revenue} onChange={(e) => setTargetEdits({ ...targetEdits, [b.id]: { ...ed, revenue: e.target.value } })} /></Field>
                      <Field label="Renewals"><input type="number" min={0} className={inputCls} value={ed.renewals} onChange={(e) => setTargetEdits({ ...targetEdits, [b.id]: { ...ed, renewals: e.target.value } })} /></Field>
                      <Field label="Attendance"><input type="number" min={0} className={inputCls} value={ed.attendance} onChange={(e) => setTargetEdits({ ...targetEdits, [b.id]: { ...ed, attendance: e.target.value } })} /></Field>
                    </div>
                  </form>
                );
              })}
            </div>
          </SectionCard>
        </div>
      )}

      <Modal open={Boolean(reviewTarget)} title={`${reviewTarget?.decision} Request?`} subtitle="An in-app notification will be sent to the Vice Admin immediately." onClose={() => setReviewTarget(null)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reviewTarget) return;
            reviewApprovalRequest(reviewTarget.id, reviewTarget.decision, user?.name ?? 'Ajay Kumar', reviewNote.trim() || undefined);
            showToast(`Request ${reviewTarget.decision.toLowerCase()} — Vice Admin notified.`);
            setReviewTarget(null);
          }}
          className="space-y-4"
        >
          <Field label="Review Note (Optional)">
            <textarea rows={3} className={`${inputCls} h-auto py-3`} placeholder="Add approval condition or rejection reason..." value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setReviewTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Confirm {reviewTarget?.decision}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
