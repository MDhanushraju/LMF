import { useMemo, useState } from 'react';
import { Plus, Download, RotateCcw, Receipt, Search } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { PaymentRecord } from '../../types';
import { exportCsv, formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, selectCompactCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminPayments() {
  const { db, addPayment, submitApprovalRequest, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);
  const [reversalTarget, setReversalTarget] = useState<PaymentRecord | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const members = useMemo(() => db.members.filter((m) => m.branchId === branchId), [db.members, branchId]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.payments
      .filter((p) => p.branchId === branchId)
      .filter((p) => {
        if (methodFilter !== 'ALL' && p.method !== methodFilter) return false;
        if (q && !`${p.id} ${p.receiptNo} ${p.memberName} ${p.memberId}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.payments, branchId, search, methodFilter]);

  const [form, setForm] = useState({
    memberId: members[0]?.id ?? '',
    amount: '',
    date: todayIso(),
    type: 'Partial' as PaymentRecord['type'],
    method: 'UPI' as PaymentRecord['method'],
    notes: '',
  });

  const showToast = (m: string) => { setToast(m); window.setTimeout(() => setToast(null), 3200); };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const member = members.find((m) => m.id === form.memberId);
    const amount = Math.max(0, Number(form.amount) || 0);
    if (!member || amount <= 0) return;
    addPayment({
      memberId: member.id,
      memberName: member.fullName,
      branchId,
      date: form.date,
      amount,
      type: form.type,
      method: form.method,
      status: amount >= member.pendingAmount && member.pendingAmount > 0 ? 'Paid' : 'Partial',
      recordedBy: user?.name ?? 'Vice Admin',
      notes: form.notes.trim() || undefined,
    });
    logActivity({
      user: user?.name ?? 'Vice Admin',
      role: 'admin',
      branchId,
      action: 'Payment Recorded',
      recordId: member.id,
      summary: `Recorded ${formatINR(amount)} (${form.method}) for ${member.fullName}.`,
    });
    setPayOpen(false);
    setForm({ ...form, amount: '', notes: '' });
    showToast(`Recorded ${formatINR(amount)} from ${member.fullName}.`);
  };

  const handleReversal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalTarget) return;
    submitApprovalRequest({
      type: 'Payment Reversal',
      branchId,
      requestedBy: user?.name ?? 'Vice Admin',
      requestedByRole: 'admin',
      amount: reversalTarget.amount,
      recordId: reversalTarget.id,
      description: `Reversal/correction request for ${reversalTarget.receiptNo} (${reversalTarget.memberName}, ${formatINR(reversalTarget.amount)}): ${reversalReason}`,
    });
    setReversalTarget(null);
    setReversalReason('');
    showToast('Payment reversal request submitted to Owner Approval Centre.');
  };

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Finance`}
        title="Payments & Receipts"
        subtitle="Record collections and issue receipts. Financial transactions cannot be deleted — request reversals via Owner approval."
        actions={
          <>
            <button
              type="button"
              onClick={() => exportCsv(`${branch?.code}-payments-${todayIso()}.csv`, ['Receipt', 'Member ID', 'Member', 'Date', 'Method', 'Amount', 'Status', 'Recorded By'], rows.map((p) => [p.receiptNo, p.memberId, p.memberName, formatDateDMY(p.date), p.method, p.amount, p.status, p.recordedBy ?? 'Admin']))}
              className={btnSecondaryCls}
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button" onClick={() => setPayOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Record Payment
            </button>
          </>
        }
      />

      <SectionCard padded={false}>
        <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search receipt, member name, or ID..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
          </div>
          <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className={selectCompactCls}>
            <option value="ALL">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Bank Transfer">Online Transfer</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr>
                <th className={tableThCls}>Receipt / Date</th>
                <th className={tableThCls}>Member</th>
                <th className={tableThCls}>Method</th>
                <th className={tableThCls}>Recorded By</th>
                <th className={`${tableThCls} text-right`}>Amount</th>
                <th className={tableThCls}>Status</th>
                <th className={`${tableThCls} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-mono text-[13px] text-white">{p.receiptNo}</div>
                    <div className="text-[12px] text-[#8E8E93]">{formatDateDMY(p.date)}</div>
                  </td>
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{p.memberName}</div>
                    <div className="text-[12px] text-[#8E8E93]">{p.memberId}</div>
                  </td>
                  <td className={tableTdCls}>{p.method}</td>
                  <td className={`${tableTdCls} text-[#A0A0A0]`}>{p.recordedBy ?? 'Staff'}</td>
                  <td className={`${tableTdCls} text-right font-bold text-emerald-400 tabular-nums`}>{formatINR(p.amount)}</td>
                  <td className={tableTdCls}><StatusBadge label={p.status} tone={p.status === 'Paid' ? 'green' : p.status === 'Partial' ? 'amber' : 'grey'} /></td>
                  <td className={`${tableTdCls} text-right whitespace-nowrap`}>
                    <div className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={() => setReceipt(p)} title="View Receipt" className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/[0.1] text-[12.5px] text-white inline-flex items-center gap-1.5 cursor-pointer">
                        <Receipt className="h-3.5 w-3.5" /> Receipt
                      </button>
                      <button type="button" onClick={() => setReversalTarget(p)} title="Request correction/reversal" className="h-9 px-3 rounded-lg bg-amber-500/12 border border-amber-500/30 text-[12.5px] text-amber-300 inline-flex items-center gap-1.5 cursor-pointer">
                        <RotateCcw className="h-3.5 w-3.5" /> Reverse
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={payOpen} title="Record Member Payment" onClose={() => setPayOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Member">
              <select required className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
                {members.map((m) => <option key={m.id} value={m.id}>{m.fullName} (Due {formatINR(m.pendingAmount)})</option>)}
              </select>
            </Field>
            <Field label="Amount (₹)"><input type="number" min={1} required className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Payment Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Method">
              <select className={selectCls} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentRecord['method'] })}>
                <option value="Cash">Cash</option><option value="UPI">UPI</option><option value="Card">Card</option><option value="Bank Transfer">Online Transfer</option><option value="Other">Other</option>
              </select>
            </Field>
          </div>
          <Field label="Notes (Optional)"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setPayOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Payment</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(receipt)} title="Official Payment Receipt" subtitle={receipt?.receiptNo} onClose={() => setReceipt(null)} maxWidth="max-w-md">
        {receipt && (
          <div className="space-y-4">
            <div className="p-5 rounded-xl bg-[#111113] border border-white/10 space-y-2.5 text-[14px]">
              <div className="flex justify-between"><span className="text-[#8E8E93]">Branch</span><span className="text-white font-medium">{branch?.name}</span></div>
              <div className="flex justify-between"><span className="text-[#8E8E93]">Member</span><span className="text-white font-medium">{receipt.memberName} ({receipt.memberId})</span></div>
              <div className="flex justify-between"><span className="text-[#8E8E93]">Date</span><span className="text-white">{formatDateDMY(receipt.date)}</span></div>
              <div className="flex justify-between"><span className="text-[#8E8E93]">Method</span><span className="text-white">{receipt.method}</span></div>
              <div className="flex justify-between pt-2 border-t border-white/10 text-[16px]"><span className="text-[#D4D4D8] font-medium">Amount Received</span><span className="text-emerald-400 font-bold tabular-nums">{formatINR(receipt.amount)}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className={btnSecondaryCls}>Print</button>
              <button type="button" onClick={() => setReceipt(null)} className={btnPrimaryCls}>Done</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(reversalTarget)} title="Request Payment Reversal" subtitle="Requires Owner approval — original transaction stays preserved." onClose={() => setReversalTarget(null)} maxWidth="max-w-md">
        <form onSubmit={handleReversal} className="space-y-4">
          <Field label="Reason for Correction / Reversal">
            <textarea required rows={3} className={`${inputCls} h-auto py-3`} placeholder="e.g., Duplicate UPI entry recorded by mistake" value={reversalReason} onChange={(e) => setReversalReason(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setReversalTarget(null)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
