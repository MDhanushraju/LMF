import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { SalaryPaymentRecord } from '../../types';
import { formatDateDMY, formatINR } from '../../utils';
import { Field, Modal, PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls } from '../../components/UiPrimitives';

export function TrainerSalaries() {
  const { db, paySalary } = useGms();
  const [paying, setPaying] = useState<SalaryPaymentRecord | null>(null);
  const [amount, setAmount] = useState(0);

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const openPay = (s: SalaryPaymentRecord) => {
    setPaying(s);
    setAmount(s.pendingAmount);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Staff Payroll"
        title="Trainer Salaries"
        subtitle="Track monthly payroll, paid amounts, pending balances, and salary payment history."
      />

      <div className="gms-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-[#151517] border-b border-white/[0.06] text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#7F7F87]">
              <tr>
                <th className="py-3.5 px-4">Trainer</th>
                <th className="py-3.5 px-4">Branch</th>
                <th className="py-3.5 px-4">Month</th>
                <th className="py-3.5 px-4">Monthly Salary</th>
                <th className="py-3.5 px-4">Paid</th>
                <th className="py-3.5 px-4">Pending</th>
                <th className="py-3.5 px-4">Payment Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {db.salaries.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-semibold text-white">{s.trainerName}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{branchName(s.branchId)}</td>
                  <td className="py-3 px-4 text-[#D4D4D4]">{s.month}</td>
                  <td className="py-3 px-4 text-white">{formatINR(s.monthlySalary)}</td>
                  <td className="py-3 px-4 text-emerald-400 font-semibold">{formatINR(s.paidAmount)}</td>
                  <td className="py-3 px-4 text-[#ff6b78] font-semibold">{formatINR(s.pendingAmount)}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{formatDateDMY(s.paymentDate)}</td>
                  <td className="py-3 px-4"><StatusBadge label={s.status} tone={s.status === 'Paid' ? 'green' : s.status === 'Partial' ? 'amber' : 'red'} /></td>
                  <td className="py-3 px-4 text-right">
                    {s.pendingAmount > 0 && (
                      <button type="button" onClick={() => openPay(s)} className={`${btnPrimaryCls} py-1.5 px-3`}>
                        <Wallet className="h-3.5 w-3.5" /> Pay
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!paying} title={paying ? `Pay Salary — ${paying.trainerName}` : ''} onClose={() => setPaying(null)}>
        {paying && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              paySalary(paying.id, Number(amount));
              setPaying(null);
            }}
            className="space-y-4"
          >
            <div className="text-sm text-[#A0A0A0]">
              Month: <strong className="text-white">{paying.month}</strong> · Pending balance:{' '}
              <strong className="text-[#ff6b78]">{formatINR(paying.pendingAmount)}</strong>
            </div>
            <Field label="Payment Amount (INR)">
              <input type="number" required min={1} max={paying.pendingAmount} className={inputCls} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </Field>
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setPaying(null)} className={btnSecondaryCls}>Cancel</button>
              <button type="submit" className={btnPrimaryCls}>Confirm Payment</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
