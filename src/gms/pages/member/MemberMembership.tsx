import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, Receipt, RefreshCw, Printer, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, formatINR, todayIso } from '../../utils';
import { Field, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

type MemTab = 'membership' | 'payments' | 'renewals';

export function MemberMembership() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as MemTab | null;
  const tab: MemTab = rawTab === 'payments' || rawTab === 'renewals' ? rawTab : 'membership';
  const setTab = (next: MemTab) => setParams(next === 'membership' ? {} : { tab: next }, { replace: true });

  const { db, submitMembershipRequest } = useGms();
  const { member, memberId, branch, plan, myPayments } = useMemberScope();
  const [reqType, setReqType] = useState<'Renewal' | 'Extension' | 'Freeze'>('Renewal');
  const [reqPlan, setReqPlan] = useState(plan?.id ?? db.plans[0]?.id ?? '');
  const [durationNote, setDurationNote] = useState('6 Months');
  const [reason, setReason] = useState('');
  const [sent, setSent] = useState(false);

  const myReqs = (db.membershipRequests ?? []).filter((r) => r.memberId === memberId);
  const daysLeft = member
    ? Math.ceil((new Date(`${member.expiryDate}T00:00:00`).getTime() - new Date(`${todayIso()}T00:00:00`).getTime()) / 86400000)
    : 0;

  if (!member) return null;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Central Club Billing"
        title="Membership & Payments"
        subtitle="View your active plan, read-only payment receipts, and submit renewal or freeze requests for admin approval."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<MemTab>
          layoutId="member-mem-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'My Membership', value: 'membership', icon: <CreditCard className="h-4 w-4" /> },
            { label: 'Payment History', value: 'payments', icon: <Receipt className="h-4 w-4" /> },
            { label: 'Renewal Requests', value: 'renewals', icon: <RefreshCw className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'membership' && (
        <SectionCard title={plan?.name ?? 'Current Membership'} action={<StatusBadge label={member.status} tone={member.status === 'Active' ? 'green' : 'red'} />}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[14px]">
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Member ID</div><div className="font-semibold text-white mt-0.5 font-mono">{member.id}</div></div>
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Branch</div><div className="font-semibold text-white mt-0.5">{branch?.name}</div></div>
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Start Date</div><div className="font-semibold text-white mt-0.5 tabular-nums">{formatDateDMY(member.planStartDate)}</div></div>
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Expiry Date</div><div className="font-semibold text-white mt-0.5 tabular-nums">{formatDateDMY(member.expiryDate)}</div></div>
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Days Remaining</div><div className={`font-bold mt-0.5 tabular-nums ${daysLeft <= 15 ? 'text-[#ff6b78]' : 'text-emerald-400'}`}>{daysLeft > 0 ? `${daysLeft} days` : 'Expired'}</div></div>
            <div className="gms-well rounded-xl p-4"><div className="text-[12px] text-[#8E8E93]">Pending Balance</div><div className="font-bold text-white mt-0.5 tabular-nums">{formatINR(member.pendingAmount)}</div></div>
          </div>
        </SectionCard>
      )}

      {tab === 'payments' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#E32636] shrink-0" />
            Payment records come directly from LMF&apos;s central ledger and cannot be edited by members. Online payment gateway integration pending.
          </div>
          <SectionCard title="Payment History" padded={false} action={<button type="button" onClick={() => window.print()} className={btnSecondaryCls}><Printer className="h-4 w-4" /> Print Receipt</button>}>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[660px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Payment ID</th>
                    <th className={tableThCls}>Date</th>
                    <th className={`${tableThCls} text-right`}>Amount</th>
                    <th className={tableThCls}>Method</th>
                    <th className={tableThCls}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {myPayments.length === 0 ? (
                    <tr><td colSpan={5} className="py-10 text-center text-[#8E8E93]">No payment records found.</td></tr>
                  ) : myPayments.map((p) => (
                    <tr key={p.id}>
                      <td className={`${tableTdCls} font-mono text-[13px] text-[#E4E4E7]`}>{p.id}</td>
                      <td className={`${tableTdCls} tabular-nums`}>{formatDateDMY(p.date)}</td>
                      <td className={`${tableTdCls} text-right font-semibold text-white tabular-nums`}>{formatINR(p.amount)}</td>
                      <td className={tableTdCls}>{p.method}</td>
                      <td className={tableTdCls}><StatusBadge label={p.status} tone={p.status === 'Paid' ? 'green' : 'amber'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {tab === 'renewals' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Submit Request" subtitle="Follows Owner / Vice Admin approval workflow" className="xl:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMembershipRequest({ memberId, branchId: member.branchId, type: reqType, requestedPlanId: reqPlan, durationNote, reason });
                setReason('');
                setSent(true);
                window.setTimeout(() => setSent(false), 3000);
              }}
              className="space-y-4"
            >
              <Field label="Request Type">
                <select className={selectCls} value={reqType} onChange={(e) => setReqType(e.target.value as 'Renewal' | 'Extension' | 'Freeze')}>
                  <option>Renewal</option><option>Extension</option><option>Freeze</option>
                </select>
              </Field>
              <Field label="Preferred Plan">
                <select className={selectCls} value={reqPlan} onChange={(e) => setReqPlan(e.target.value)}>
                  {db.plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatINR(p.price)}</option>)}
                </select>
              </Field>
              <Field label="Duration Note"><input required className={inputCls} value={durationNote} onChange={(e) => setDurationNote(e.target.value)} /></Field>
              <Field label="Reason / Details"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
              <button type="submit" className={`${btnPrimaryCls} w-full`}>Submit {reqType} Request</button>
              {sent && <div className="text-[13px] text-emerald-400">Request submitted to branch Vice Admin!</div>}
            </form>
          </SectionCard>

          <SectionCard title="My Request History" className="xl:col-span-7">
            {myReqs.length === 0 ? (
              <div className="py-10 text-center text-[#8E8E93]">No renewal, extension, or freeze requests submitted yet.</div>
            ) : (
              <div className="space-y-3">
                {myReqs.map((r) => (
                  <div key={r.id} className="gms-well rounded-xl p-4 flex justify-between items-center gap-3">
                    <div>
                      <div className="font-semibold text-white">{r.type} — {r.durationNote}</div>
                      <div className="text-[12.5px] text-[#A0A0A0]">{formatDateDMY(r.submittedAt)} · {r.reason}</div>
                    </div>
                    <StatusBadge label={r.status} tone={r.status === 'Approved' ? 'green' : r.status === 'Rejected' ? 'red' : 'amber'} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
