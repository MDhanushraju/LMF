import { useMemo, useState } from 'react';
import { Plus, AlertTriangle, Paperclip } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { ExpenseCategory } from '../../types';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Rent', 'Electricity', 'Water', 'Internet', 'Cleaning',
  'Equipment Maintenance', 'Staff Expenses', 'Marketing', 'Other',
];

export function AdminExpenses() {
  const { db, addExpense, submitApprovalRequest, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const limit = db.settings.policy?.expenseApprovalLimit ?? 10000;

  const [statusTab, setStatusTab] = useState<'ALL' | 'Approved' | 'Pending' | 'Rejected'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    category: 'Cleaning' as ExpenseCategory,
    amount: '',
    date: todayIso(),
    paidTo: '',
    paymentMethod: 'UPI' as 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Other',
    description: '',
    receiptName: '',
  });

  const rows = useMemo(
    () =>
      db.expenses
        .filter((e) => e.branchId === branchId)
        .filter((e) => statusTab === 'ALL' || (e.approvalStatus ?? 'Approved') === statusTab)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.expenses, branchId, statusTab]
  );

  const amountNum = Number(form.amount) || 0;
  const requiresApproval = amountNum > limit;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expId = `EXP-${Date.now().toString().slice(-5)}`;
    const status = requiresApproval ? 'Pending' : 'Approved';
    addExpense({
      branchId,
      category: form.category,
      amount: amountNum,
      date: form.date,
      paidTo: form.paidTo.trim() || 'Vendor',
      paymentMethod: form.paymentMethod,
      description: form.description.trim(),
      receiptName: form.receiptName || undefined,
      recordedBy: user?.name ?? 'Vice Admin',
      approvalStatus: status,
    });
    if (requiresApproval) {
      submitApprovalRequest({
        type: 'Expense Over Limit',
        branchId,
        requestedBy: user?.name ?? 'Vice Admin',
        requestedByRole: 'admin',
        amount: amountNum,
        recordId: expId,
        description: `${form.category}: ${form.description}`,
        attachmentName: form.receiptName || undefined,
      });
      setToast(`Expense exceeds ${formatINR(limit)} limit — submitted for Owner approval.`);
    } else {
      logActivity({
        user: user?.name ?? 'Vice Admin',
        role: 'admin',
        branchId,
        action: 'Expense Recorded',
        recordId: expId,
        summary: `Recorded ${form.category} expense of ${formatINR(amountNum)}.`,
      });
      setToast(`Recorded ${formatINR(amountNum)} ${form.category} expense.`);
    }
    window.setTimeout(() => setToast(null), 3500);
    setModalOpen(false);
    setForm({ ...form, amount: '', paidTo: '', description: '', receiptName: '' });
  };

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow="Branch Expenses"
        title="Expense Management"
        subtitle={`Direct recording up to ${formatINR(limit)}. Larger expenses automatically route to Owner Approval.`}
        actions={<button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Add Expense</button>}
      />

      <SegmentedControl<'ALL' | 'Approved' | 'Pending' | 'Rejected'>
        layoutId="admin-exp-tab"
        value={statusTab}
        onChange={setStatusTab}
        options={[
          { label: 'All', value: 'ALL' },
          { label: 'Approved', value: 'Approved' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
      />

      <SectionCard padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[780px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Category &amp; Description</th>
                <th className={tableThCls}>Paid To / Method</th>
                <th className={tableThCls}>Recorded By</th>
                <th className={`${tableThCls} text-right`}>Amount</th>
                <th className={tableThCls}>Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No expenses in this status.</td></tr>
              ) : rows.map((ex) => {
                const st = ex.approvalStatus ?? 'Approved';
                return (
                  <tr key={ex.id} className="hover:bg-white/[0.025]">
                    <td className={tableTdCls}>{formatDateDMY(ex.date)}</td>
                    <td className={tableTdCls}>
                      <div className="font-semibold text-white">{ex.category}</div>
                      <div className="text-[12.5px] text-[#A0A0A0]">{ex.description}</div>
                      {ex.receiptName && (
                        <div className="text-[11.5px] text-sky-300 inline-flex items-center gap-1 mt-0.5"><Paperclip className="h-3 w-3" /> {ex.receiptName}</div>
                      )}
                    </td>
                    <td className={tableTdCls}>
                      <div className="text-white">{ex.paidTo}</div>
                      <div className="text-[12px] text-[#8E8E93]">{ex.paymentMethod ?? 'UPI'}</div>
                    </td>
                    <td className={`${tableTdCls} text-[#A0A0A0]`}>{ex.recordedBy ?? 'Staff'}</td>
                    <td className={`${tableTdCls} text-right font-bold text-white tabular-nums`}>{formatINR(ex.amount)}</td>
                    <td className={tableTdCls}>
                      <StatusBadge label={st} tone={st === 'Approved' ? 'green' : st === 'Pending' ? 'amber' : 'red'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={modalOpen} title="Add Branch Expense" subtitle={`Approval limit: ${formatINR(limit)}`} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount (₹)"><input type="number" min={1} required className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Payment Method">
              <select className={selectCls} value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as typeof form.paymentMethod })}>
                <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option><option value="Bank Transfer">Bank Transfer</option><option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Paid To"><input required className={inputCls} value={form.paidTo} onChange={(e) => setForm({ ...form, paidTo: e.target.value })} /></Field>
            <Field label="Receipt / Bill (Optional)">
              <input type="file" className="w-full text-[13.5px] text-[#A0A0A0] pt-2.5" onChange={(e) => setForm({ ...form, receiptName: e.target.files?.[0]?.name ?? '' })} />
            </Field>
          </div>
          {requiresApproval && (
            <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[13.5px] text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
              Amount exceeds your {formatINR(limit)} threshold. This expense will be saved as Pending and sent to the Owner for approval.
            </div>
          )}
          <Field label="Description"><textarea required rows={2} className={`${inputCls} h-auto py-3`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{requiresApproval ? 'Submit for Owner Approval' : 'Record Expense'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
