import { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { PaymentRecord } from '../../types';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminMemberships() {
  const { db, renewMembership, submitApprovalRequest, logActivity } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const maxDiscount = db.settings.policy?.maxDiscountPercent ?? 10;

  const [renewOpen, setRenewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const members = useMemo(() => db.members.filter((m) => m.branchId === branchId), [db.members, branchId]);

  const [form, setForm] = useState({
    memberId: members[0]?.id ?? '',
    planId: db.plans[0]?.id ?? '',
    discountPercent: '0',
    method: 'UPI' as PaymentRecord['method'],
    reason: '',
  });

  const selectedPlan = db.plans.find((p) => p.id === form.planId) ?? db.plans[0];
  const discountPct = Math.max(0, Math.min(100, Number(form.discountPercent) || 0));
  const finalAmount = Math.round((selectedPlan?.price ?? 0) * (1 - discountPct / 100));
  const needsApproval = discountPct > maxDiscount;

  const showToast = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleRenew = (e: React.FormEvent) => {
    e.preventDefault();
    const member = members.find((m) => m.id === form.memberId);
    if (!member || !selectedPlan) return;

    if (needsApproval) {
      submitApprovalRequest({
        type: 'Membership Discount',
        branchId,
        requestedBy: user?.name ?? 'Vice Admin',
        requestedByRole: 'admin',
        amount: selectedPlan.price - finalAmount,
        recordId: member.id,
        description: `${discountPct}% discount (limit ${maxDiscount}%) on ${selectedPlan.name} renewal for ${member.fullName}. ${form.reason}`,
      });
      setRenewOpen(false);
      showToast(`Discount exceeds ${maxDiscount}% limit — sent to Owner Approval Centre.`);
      return;
    }

    renewMembership({
      memberId: member.id,
      planId: selectedPlan.id,
      startDate: todayIso(),
      amountPaid: finalAmount,
      method: form.method,
    });
    logActivity({
      user: user?.name ?? 'Vice Admin',
      role: 'admin',
      branchId,
      action: 'Membership Renewed',
      recordId: member.id,
      summary: `Renewed ${member.fullName} to ${selectedPlan.name} (${discountPct}% discount, ${formatINR(finalAmount)}).`,
    });
    setRenewOpen(false);
    showToast(`Renewed ${member.fullName} on ${selectedPlan.name}!`);
  };

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-[#E32636]/45 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow="Plans & Renewals"
        title="Membership Management"
        subtitle={`Global plan pricing is read-only. Direct discounts permitted up to ${maxDiscount}% (Owner-configured policy).`}
        actions={<button type="button" onClick={() => setRenewOpen(true)} className={btnPrimaryCls}><RefreshCw className="h-4 w-4" /> Renew / Assign Plan</button>}
      />

      {/* Read-only Global Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {db.plans.map((p) => (
          <div key={p.id} className="gms-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#E32636]">{p.durationMonths} Months</span>
              <StatusBadge label="Global Plan" tone="grey" />
            </div>
            <h3 className="text-[20px] font-bold text-white">{p.name}</h3>
            <div className="text-[26px] font-extrabold text-white tabular-nums">{formatINR(p.price)}</div>
            <ul className="space-y-1.5 text-[13.5px] text-[#A0A0A0] pt-2 border-t border-white/[0.06]">
              {p.benefits.map((b) => <li key={b} className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> {b}</li>)}
            </ul>
          </div>
        ))}
      </div>

      {/* Branch Member Expiry Tracker */}
      <SectionCard title="Branch Membership Tracker" padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[740px]">
            <thead>
              <tr>
                <th className={tableThCls}>Member</th>
                <th className={tableThCls}>Current Plan</th>
                <th className={tableThCls}>Start</th>
                <th className={tableThCls}>Expiry</th>
                <th className={tableThCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{m.fullName}</div>
                    <div className="text-[12px] font-mono text-[#8E8E93]">{m.id}</div>
                  </td>
                  <td className={tableTdCls}>{db.plans.find((p) => p.id === m.planId)?.name ?? m.planId}</td>
                  <td className={tableTdCls}>{formatDateDMY(m.planStartDate)}</td>
                  <td className={tableTdCls}>{formatDateDMY(m.expiryDate)}</td>
                  <td className={tableTdCls}><StatusBadge label={m.status} tone={m.status === 'Active' ? 'green' : 'red'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={renewOpen} title="Renew / Assign Membership" subtitle={`Discounts above ${maxDiscount}% automatically route to Owner Approval.`} onClose={() => setRenewOpen(false)}>
        <form onSubmit={handleRenew} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Member">
              <select required className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
                {members.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
              </select>
            </Field>
            <Field label="Plan">
              <select required className={selectCls} value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
                {db.plans.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.price)})</option>)}
              </select>
            </Field>
            <Field label="Discount (%)" hint={`Limit: ${maxDiscount}%`}>
              <input type="number" min={0} max={100} className={inputCls} value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: e.target.value })} />
            </Field>
            <Field label="Payment Method">
              <select className={selectCls} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentRecord['method'] })}>
                <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option><option value="Bank Transfer">Online Transfer</option><option value="Other">Other</option>
              </select>
            </Field>
          </div>
          {needsApproval && (
            <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[13.5px] text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
              Discount of {discountPct}% exceeds the Owner limit ({maxDiscount}%). Submitting will create an approval request instead of applying immediately.
            </div>
          )}
          <div className="p-3.5 rounded-xl gms-well flex justify-between items-center text-[15px]">
            <span className="text-[#A0A0A0]">Final Renewal Amount</span>
            <span className="font-bold text-white tabular-nums">{formatINR(finalAmount)}</span>
          </div>
          <Field label={needsApproval ? 'Reason for Special Discount (Required)' : 'Notes (Optional)'}>
            <input required={needsApproval} className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setRenewOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>{needsApproval ? 'Request Owner Approval' : 'Confirm Renewal'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
