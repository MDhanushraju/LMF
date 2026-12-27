import { useMemo, useState } from 'react';
import { ClipboardCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateDMY, formatDateTimeDMY, formatINR, todayIso } from '../../utils';
import { Field, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminDailyClosing() {
  const { db, submitDailyClosing } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [businessDate, setBusinessDate] = useState(todayIso());
  const [issuesNotes, setIssuesNotes] = useState('');
  const [revisionReason, setRevisionReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Live recorded figures for selected business date & branch
  const metrics = useMemo(() => {
    const dayPays = db.payments.filter((p) => p.branchId === branchId && p.date === businessDate && p.type !== 'Refund');
    const sum = (m: string) => dayPays.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0);
    const cash = sum('Cash');
    const upi = sum('UPI');
    const card = sum('Card');
    const transfer = sum('Bank Transfer');
    const other = sum('Other');
    return {
      totalAttendance: db.attendance.filter((a) => a.branchId === branchId && a.date === businessDate).length,
      newRegistrations: db.members.filter((m) => m.branchId === branchId && m.registrationDate === businessDate).length,
      membershipRenewals: dayPays.filter((p) => p.type === 'Renewal').length,
      recordedCash: cash,
      recordedUpi: upi,
      recordedCard: card,
      recordedTransfer: transfer,
      recordedOther: other,
      recordedCollections: cash + upi + card + transfer + other,
      expensesRecorded: db.expenses.filter((e) => e.branchId === branchId && e.date === businessDate).reduce((s, e) => s + e.amount, 0),
      pendingPayments: db.members.filter((m) => m.branchId === branchId).reduce((s, m) => s + m.pendingAmount, 0),
    };
  }, [db, branchId, businessDate]);

  const [actual, setActual] = useState({
    cash: String(metrics.recordedCash),
    upi: String(metrics.recordedUpi),
    card: String(metrics.recordedCard),
    transfer: String(metrics.recordedTransfer),
    other: String(metrics.recordedOther),
  });

  const syncWithRecorded = () =>
    setActual({
      cash: String(metrics.recordedCash),
      upi: String(metrics.recordedUpi),
      card: String(metrics.recordedCard),
      transfer: String(metrics.recordedTransfer),
      other: String(metrics.recordedOther),
    });

  const aCash = Number(actual.cash) || 0;
  const aUpi = Number(actual.upi) || 0;
  const aCard = Number(actual.card) || 0;
  const aTransfer = Number(actual.transfer) || 0;
  const aOther = Number(actual.other) || 0;
  const actualTotal = aCash + aUpi + aCard + aTransfer + aOther;
  const discrepancy = actualTotal - metrics.recordedCollections;

  const existingForDate = (db.dailyClosings ?? []).filter(
    (c) => c.branchId === branchId && c.businessDate === businessDate
  );
  const branchClosings = (db.dailyClosings ?? [])
    .filter((c) => c.branchId === branchId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = submitDailyClosing({
      branchId,
      businessDate,
      submittedBy: user?.name ?? 'Vice Admin',
      revision: existingForDate.length + 1,
      revisionReason: existingForDate.length > 0 ? revisionReason.trim() : undefined,
      ...metrics,
      actualCash: aCash,
      actualUpi: aUpi,
      actualCard: aCard,
      actualTransfer: aTransfer,
      actualOther: aOther,
      discrepancy,
      issuesNotes: issuesNotes.trim() || 'No operational issues reported.',
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not submit closing report.');
      return;
    }
    setIssuesNotes('');
    setRevisionReason('');
    setToast(`Daily Closing Report submitted for ${formatDateDMY(businessDate)}. Visible to Owner now.`);
    window.setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6 w-full">
      {toast && <div role="status" className="fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-xl bg-[#1C1C1E] border border-emerald-500/40 text-[14px] text-white shadow-2xl">{toast}</div>}

      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} End-of-Day`}
        title="Daily Closing & Reconciliation"
        subtitle="Compare counted Cash, UPI, and Card collections against actual recorded payments before closing the business day."
        actions={
          <input
            type="date"
            value={businessDate}
            onChange={(e) => {
              setBusinessDate(e.target.value);
              setError(null);
            }}
            className={`${inputCls} w-auto h-11`}
          />
        }
      />

      {/* Reconciliation Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title="Payment Method Reconciliation"
          subtitle={`Recorded vs Counted totals for ${formatDateDMY(businessDate)}`}
          className="xl:col-span-7"
          action={
            <button type="button" onClick={syncWithRecorded} className="text-[13px] font-semibold text-[#E32636] hover:text-white cursor-pointer">
              Match Recorded
            </button>
          }
        >
          <div className="space-y-3">
            {[
              { key: 'cash', label: 'Cash', rec: metrics.recordedCash, val: actual.cash },
              { key: 'upi', label: 'UPI', rec: metrics.recordedUpi, val: actual.upi },
              { key: 'card', label: 'Card', rec: metrics.recordedCard, val: actual.card },
              { key: 'transfer', label: 'Bank Transfer', rec: metrics.recordedTransfer, val: actual.transfer },
              { key: 'other', label: 'Other', rec: metrics.recordedOther, val: actual.other },
            ].map((row) => {
              const diff = (Number(row.val) || 0) - row.rec;
              return (
                <div key={row.key} className="grid grid-cols-12 items-center gap-3 p-3 rounded-xl gms-well">
                  <div className="col-span-4 sm:col-span-3 font-medium text-white text-[14.5px]">{row.label}</div>
                  <div className="col-span-4 sm:col-span-3 text-[13px] text-[#A0A0A0] tabular-nums">
                    Recorded: <strong className="text-white">{formatINR(row.rec)}</strong>
                  </div>
                  <div className="col-span-4 sm:col-span-4">
                    <input
                      type="number"
                      min={0}
                      value={row.val}
                      onChange={(e) => setActual({ ...actual, [row.key]: e.target.value })}
                      className={`${inputCls} h-10 text-[14px] tabular-nums`}
                      aria-label={`Actual ${row.label}`}
                    />
                  </div>
                  <div className={`hidden sm:block sm:col-span-2 text-right text-[13px] font-bold tabular-nums ${diff === 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {diff === 0 ? '₹0' : `${diff > 0 ? '+' : ''}${formatINR(diff)}`}
                  </div>
                </div>
              );
            })}

            {/* Discrepancy Banner */}
            <div
              className={`mt-4 p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                discrepancy === 0
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/12 border-amber-500/35 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2.5 text-[14.5px] font-semibold">
                {discrepancy === 0 ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                {discrepancy === 0
                  ? 'Reconciliation Balanced (₹0 variance)'
                  : `Variance Detected: ${discrepancy > 0 ? '+' : ''}${formatINR(discrepancy)} (${discrepancy > 0 ? 'Over' : 'Short'})`}
              </div>
              <div className="text-[14px] text-white tabular-nums">
                Counted <strong>{formatINR(actualTotal)}</strong> vs Recorded <strong>{formatINR(metrics.recordedCollections)}</strong>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Daily Summary & Submit" className="xl:col-span-5">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-[13.5px]">
              {[
                ['Attendance', metrics.totalAttendance],
                ['New Registrations', metrics.newRegistrations],
                ['Renewals', metrics.membershipRenewals],
                ['Expenses Today', formatINR(metrics.expensesRecorded)],
              ].map(([k, v]) => (
                <div key={String(k)} className="gms-well p-3 rounded-xl">
                  <div className="text-[#8E8E93] text-[12px]">{k}</div>
                  <div className="text-white font-bold text-[17px] mt-0.5 tabular-nums">{v}</div>
                </div>
              ))}
            </div>

            {existingForDate.length > 0 && (
              <Field label={`Revision Reason (Required — Rev ${existingForDate.length + 1})`}>
                <input
                  required
                  placeholder="Why are you revising today's submitted report?"
                  className={inputCls}
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                />
              </Field>
            )}

            <Field label="Operational Issues / Handover Notes">
              <textarea
                rows={3}
                className={`${inputCls} h-auto py-3`}
                placeholder="Equipment notes, shift handovers, member follow-ups..."
                value={issuesNotes}
                onChange={(e) => setIssuesNotes(e.target.value)}
              />
            </Field>

            {error && <div className="p-3 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 text-[13.5px] text-[#ff6b78]">{error}</div>}

            <button type="submit" className={`${btnPrimaryCls} w-full h-12`}>
              <ClipboardCheck className="h-4.5 w-4.5" />
              {existingForDate.length > 0 ? 'Submit Revised Closing Report' : 'Submit Daily Closing Report'}
            </button>
          </div>
        </SectionCard>
      </form>

      {/* Submission History */}
      <SectionCard title="Submitted Closing Reports" subtitle="Owner reviews and acknowledges every daily closing report." padded={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr>
                <th className={tableThCls}>Business Date</th>
                <th className={tableThCls}>Submitted By</th>
                <th className={`${tableThCls} text-right`}>Recorded</th>
                <th className={`${tableThCls} text-right`}>Counted</th>
                <th className={`${tableThCls} text-right`}>Variance</th>
                <th className={tableThCls}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {branchClosings.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{formatDateDMY(c.businessDate)} <span className="text-[12px] text-[#8E8E93]">Rev {c.revision}</span></div>
                    <div className="text-[12px] text-[#8E8E93]">{c.id}</div>
                  </td>
                  <td className={tableTdCls}>
                    <div>{c.submittedBy}</div>
                    <div className="text-[12px] text-[#8E8E93]">{formatDateTimeDMY(c.submittedAt)}</div>
                  </td>
                  <td className={`${tableTdCls} text-right tabular-nums`}>{formatINR(c.recordedCollections)}</td>
                  <td className={`${tableTdCls} text-right tabular-nums`}>{formatINR(c.actualCash + c.actualUpi + c.actualCard + c.actualTransfer + c.actualOther)}</td>
                  <td className={`${tableTdCls} text-right font-semibold tabular-nums ${c.discrepancy === 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {c.discrepancy === 0 ? '₹0' : formatINR(c.discrepancy)}
                  </td>
                  <td className={tableTdCls}>
                    <StatusBadge label={c.status} tone={c.status === 'Acknowledged' ? 'green' : 'amber'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
