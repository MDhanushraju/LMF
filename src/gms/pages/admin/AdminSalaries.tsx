import { useMemo, useState } from 'react';
import { Wallet, Send } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateDMY, formatINR } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminSalaries() {
  const { db, paySalary, submitApprovalRequest, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';

  const [payTarget, setPayTarget] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [changeTarget, setChangeTarget] = useState<string | null>(null);
  const [changeForm, setChangeForm] = useState({ proposed: '', reason: '' });
  const [toast, setToast] = useState<string | null>(null);

  const salaries = useMemo(() => db.salaries.filter((s) => s.branchId === branchId), [db.salaries, branchId]);
  const showToast = (m: string) => { setToast(m); window.setTimeout(() => setToast(null), 3200); };

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Math.max(0, Number(payAmt) || 0);
    if (amt <= 0) return;
    paySalary(payTarget, amt);
    logActivity({
      user: user?.name ?? 'Vice Admin',
      role: 'admin',
      branchId,
      action: 'Trainer Salary Paid',
      recordId: payTarget,
      summary: `Recorded salary disbursement of ${formatINR(amt)}.`,
    });
    setPayTarget(null);
    setPayAmt('');
    showToast(`Recorded salary payment of ${formatINR(amt)}.`);
  };

  const handleChangeReq = (e: React.FormEvent) => {
    e.preventDefault();
    const s = salaries.find((x) => x.id === changeTarget);
    if (!s) return;
    submitApprovalRequest({
      type: 'Trainer Salary Change',
      branchId,
      requestedBy: user?.name ?? 'Vice Admin',
      requestedByRole: 'admin',
      amount: Number(changeForm.proposed) || 0,
      recordId: s.trainerId,
      description: `Request base salary change for ${s.trainerName} from ${formatINR(s.monthlySalary)} to ${formatINR(Number(changeForm.proposed) || 0)}. Reason: ${changeForm.reason}`,
    });
    setChangeTarget(null);
    setChangeForm({ proposed: '', reason: '' });
    showToast('Salary change request sent to Owner.');
  };

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow="Payroll (Branch-Only)"
        title="Trainer Salaries"
        subtitle="Track monthly disbursements. Owner-defined base salaries cannot be modified directly — submit a change request instead."
      />

      <SectionCard padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[780px]">
            <thead>
              <tr>
                <th className={tableThCls}>Trainer</th>
                <th className={tableThCls}>Month</th>
                <th className={`${tableThCls} text-right`}>Base Salary</th>
                <th className={`${tableThCls} text-right`}>Paid</th>
                <th className={`${tableThCls} text-right`}>Pending</th>
                <th className={tableThCls}>Status</th>
                <th className={`${tableThCls} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {salaries.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{s.trainerName}</div>
                    <div className="text-[12px] text-[#8E8E93]">{s.trainerId}</div>
                  </td>
                  <td className={tableTdCls}>{s.month}</td>
                  <td className={`${tableTdCls} text-right font-semibold text-white tabular-nums`}>{formatINR(s.monthlySalary)}</td>
                  <td className={`${tableTdCls} text-right text-emerald-400 font-semibold tabular-nums`}>{formatINR(s.paidAmount)}</td>
                  <td className={`${tableTdCls} text-right text-[#ff6b78] font-semibold tabular-nums`}>{formatINR(s.pendingAmount)}</td>
                  <td className={tableTdCls}>
                    <StatusBadge label={s.status} tone={s.status === 'Paid' ? 'green' : s.status === 'Partial' ? 'amber' : 'red'} />
                    {s.paymentDate && <div className="text-[11px] text-[#8E8E93] mt-1">{formatDateDMY(s.paymentDate)}</div>}
                  </td>
                  <td className={`${tableTdCls} text-right whitespace-nowrap`}>
                    <div className="inline-flex gap-2">
                      {s.pendingAmount > 0 && (
                        <button type="button" onClick={() => { setPayTarget(s.id); setPayAmt(String(s.pendingAmount)); }} className="h-9 px-3 rounded-lg bg-[#E32636] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                          <Wallet className="h-3.5 w-3.5" /> Pay
                        </button>
                      )}
                      <button type="button" onClick={() => { setChangeTarget(s.id); setChangeForm({ proposed: String(s.monthlySalary), reason: '' }); }} className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/[0.1] text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer">
                        <Send className="h-3.5 w-3.5" /> Change Req
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={Boolean(payTarget)} title="Record Salary Payment" onClose={() => setPayTarget(null)} maxWidth="max-w-md">
        <form onSubmit={handlePay} className="space-y-4">
          <Field label="Disbursement Amount (₹)"><input type="number" min={1} required className={inputCls} value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setPayTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Record Payment</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(changeTarget)} title="Request Salary Change" subtitle="Requires Owner approval." onClose={() => setChangeTarget(null)} maxWidth="max-w-md">
        <form onSubmit={handleChangeReq} className="space-y-4">
          <Field label="Proposed Monthly Salary (₹)"><input type="number" min={0} required className={inputCls} value={changeForm.proposed} onChange={(e) => setChangeForm({ ...changeForm, proposed: e.target.value })} /></Field>
          <Field label="Justification"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={changeForm.reason} onChange={(e) => setChangeForm({ ...changeForm, reason: e.target.value })} /></Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setChangeTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Send to Owner</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
