import { useMemo, useState } from 'react';
import { History, Search, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateTimeDMY } from '../../utils';
import { PageHeader, SectionCard, StatusBadge, inputCls, tableTdCls, tableThCls } from '../../components/UiPrimitives';

export function AdminActivityLogs() {
  const { db } = useGms();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const [search, setSearch] = useState('');

  const logs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (db.activityLogs ?? [])
      .filter((l) => l.branchId === branchId)
      .filter((l) => !q || `${l.user} ${l.action} ${l.recordId} ${l.summary}`.toLowerCase().includes(q))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [db.activityLogs, branchId, search]);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Audit Trail"
        title="Activity Logs"
        subtitle="Append-only operational history for your branch. Logs cannot be edited or deleted."
        actions={<StatusBadge label="Append-Only" tone="blue" />}
      />

      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#E32636] shrink-0" />
        Every member registration, renewal, payment, manual attendance correction, expense, approval request, and daily closing submission is logged automatically.
      </div>

      <SectionCard padded={false}>
        <div className="p-4 sm:p-5 border-b border-white/[0.06]">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by action, user, or record ID..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr>
                <th className={tableThCls}>Date &amp; Time</th>
                <th className={tableThCls}>User / Role</th>
                <th className={tableThCls}>Action</th>
                <th className={tableThCls}>Record</th>
                <th className={tableThCls}>Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {logs.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-[#8E8E93]"><History className="h-6 w-6 mx-auto mb-2 opacity-50" />No activity logs yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.025]">
                  <td className={`${tableTdCls} text-[13px] whitespace-nowrap`}>{formatDateTimeDMY(l.timestamp)}</td>
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{l.user}</div>
                    <div className="text-[11.5px] uppercase tracking-[0.1em] text-[#8E8E93]">{l.role}</div>
                  </td>
                  <td className={tableTdCls}><StatusBadge label={l.action} tone="grey" /></td>
                  <td className={`${tableTdCls} font-mono text-[13px] text-[#D4D4D8]`}>
                    <div>{l.recordId}</div>
                    <div className="text-[11px] text-[#6E6E77]">{l.id}</div>
                  </td>
                  <td className={`${tableTdCls} text-[#C4C4C8] max-w-[340px]`}>{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
