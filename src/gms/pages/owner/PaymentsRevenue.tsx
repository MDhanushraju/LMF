import { useMemo, useState } from 'react';
import { Plus, IndianRupee, Receipt, Wallet, Clock, Download } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { PaymentRecord } from '../../types';
import { exportCsv, formatDateDMY, formatINR, formatINRCompact, todayIso } from '../../utils';
import { Field, KpiCard, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

export function PaymentsRevenue() {
  const { db, addPayment } = useGms();
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    memberId: db.members[0]?.id ?? '',
    amount: 2500,
    type: 'Renewal' as PaymentRecord['type'],
    method: 'UPI' as PaymentRecord['method'],
    date: todayIso(),
    notes: '',
  });

  const scopedPayments = useMemo(
    () =>
      db.payments.filter(
        (p) =>
          (branchFilter === 'ALL' || p.branchId === branchFilter) &&
          (typeFilter === 'ALL' || p.type === typeFilter)
      ),
    [db.payments, branchFilter, typeFilter]
  );

  const totalRevenue = db.payments
    .filter((p) => (branchFilter === 'ALL' || p.branchId === branchFilter) && p.type !== 'Refund')
    .reduce((s, p) => s + p.amount, 0);
  const totalRefunds = db.payments
    .filter((p) => (branchFilter === 'ALL' || p.branchId === branchFilter) && p.type === 'Refund')
    .reduce((s, p) => s + p.amount, 0);
  const totalExpenses = db.expenses
    .filter((e) => branchFilter === 'ALL' || e.branchId === branchFilter)
    .reduce((s, e) => s + e.amount, 0);
  const pendingAmount = db.members
    .filter((m) => branchFilter === 'ALL' || m.branchId === branchFilter)
    .reduce((s, m) => s + m.pendingAmount, 0);
  const actualCollections = totalRevenue - totalRefunds;
  const netCollection = actualCollections - totalExpenses;

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const m = db.members.find((x) => x.id === form.memberId);
    if (!m) return;
    addPayment({
      memberId: m.id,
      memberName: m.fullName,
      branchId: m.branchId,
      date: form.date,
      amount: Number(form.amount),
      type: form.type,
      method: form.method,
      status: form.type === 'Refund' ? 'Refunded' : form.type === 'Partial' ? 'Partial' : 'Paid',
      notes: form.notes,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Ledger"
        title="Payments & Revenue"
        subtitle="Clearly separated revenue, collections, refunds, expenses, and net collection."
        actions={
          <>
            <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectCompactCls}>
              <option value="ALL">All Branches</option>
              {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button
              type="button"
              onClick={() =>
                exportCsv(
                  `lmf-payments-${todayIso()}.csv`,
                  ['Receipt', 'Member ID', 'Member', 'Branch', 'Date', 'Type', 'Method', 'Amount', 'Status'],
                  scopedPayments.map((p) => [p.receiptNo, p.memberId, p.memberName, branchName(p.branchId), formatDateDMY(p.date), p.type, p.method, p.amount, p.status])
                )
              }
              className={btnSecondaryCls}
            >
              <Download className="h-4 w-4" /> Export
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" /> Record Payment
            </button>
          </>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Revenue" value={formatINRCompact(actualCollections)} sub={`Refunds: ${formatINR(totalRefunds)}`} icon={<IndianRupee className="h-4 w-4" />} accent />
        <KpiCard label="Pending Amount" value={formatINRCompact(pendingAmount)} sub="Outstanding member dues" icon={<Clock className="h-4 w-4" />} />
        <KpiCard label="Total Expenses" value={formatINRCompact(totalExpenses)} sub="Operational spend" icon={<Receipt className="h-4 w-4" />} />
        <KpiCard label="Net Collection" value={formatINRCompact(netCollection)} sub="Revenue − Expenses" icon={<Wallet className="h-4 w-4" />} accent />
      </div>

      <div className="gms-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white">Payment History</h2>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectCompactCls}>
            <option value="ALL">All Types</option>
            <option value="Membership">Membership</option>
            <option value="Personal Training">Personal Training</option>
            <option value="Renewal">Renewal</option>
            <option value="Partial">Partial</option>
            <option value="Refund">Refund</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-[#151517] border-b border-white/[0.06] text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#7F7F87]">
              <tr>
                <th className="py-3 px-4">Receipt</th>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {scopedPayments.slice(0, 50).map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-mono text-xs text-[#D4D4D4]">{p.receiptNo}</td>
                  <td className="py-3 px-4 font-medium text-white">{p.memberName}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{branchName(p.branchId)}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{formatDateDMY(p.date)}</td>
                  <td className="py-3 px-4 text-white">{p.type}</td>
                  <td className="py-3 px-4 text-[#D4D4D4]">{p.method}</td>
                  <td className={`py-3 px-4 font-bold ${p.type === 'Refund' ? 'text-[#ff6b78]' : 'text-emerald-400'}`}>
                    {p.type === 'Refund' ? '-' : ''}{formatINR(p.amount)}
                  </td>
                  <td className="py-3 px-4"><StatusBadge label={p.status} tone={p.status === 'Paid' ? 'green' : p.status === 'Partial' ? 'amber' : p.status === 'Refunded' ? 'blue' : 'red'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Record Payment / Refund" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Member">
            <select className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {db.members.slice(0, 80).map((m) => (
                <option key={m.id} value={m.id}>{m.fullName} ({m.id}) — Due {formatINR(m.pendingAmount)}</option>
              ))}
            </select>
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Payment Type">
              <select className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PaymentRecord['type'] })}>
                <option value="Membership">Membership</option>
                <option value="Personal Training">Personal Training</option>
                <option value="Renewal">Renewal</option>
                <option value="Partial">Partial</option>
                <option value="Refund">Refund</option>
              </select>
            </Field>
            <Field label="Payment Method">
              <select className={selectCls} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentRecord['method'] })}>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </Field>
            <Field label="Amount (INR)"><input type="number" required min={1} className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Save Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
