import { useMemo, useState } from 'react';
import { Fingerprint, Plus, Search, ShieldCheck } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { formatDateDMY, todayIso } from '../../utils';
import {
  Field,
  KpiCard,
  Modal,
  PageHeader,
  SectionCard,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';

export function AdminAttendance() {
  const { db, recordManualAttendance } = useGms();
  const { user } = useAuth();
  const { lockedBranchId } = useBranchScope();
  const branchId = lockedBranchId ?? 'BR-KMN';
  const branch = db.branches.find((b) => b.id === branchId);

  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('month');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const branchMembers = db.members.filter((m) => m.branchId === branchId);
  const [form, setForm] = useState({
    memberId: branchMembers[0]?.id ?? '',
    date: todayIso(),
    checkInTime: '06:30 AM',
    reason: '',
  });

  const today = todayIso();
  const branchAttendance = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    const q = search.trim().toLowerCase();
    return db.attendance
      .filter((a) => a.branchId === branchId)
      .filter((a) => {
        if (period === 'today' && a.date !== today) return false;
        if (period === 'week') {
          const diff = (now.getTime() - new Date(`${a.date}T00:00:00`).getTime()) / 86400000;
          if (diff < 0 || diff > 7) return false;
        }
        if (period === 'month' && !a.date.startsWith(today.slice(0, 7))) return false;
        if (q && !`${a.memberName} ${a.memberId} ${a.device}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.attendance, branchId, period, search, today]);

  const todayCount = db.attendance.filter((a) => a.branchId === branchId && a.date === today).length;
  const manualCount = branchAttendance.filter((a) => a.verificationStatus === 'Manual').length;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.memberId || !form.reason.trim()) return;
    recordManualAttendance({
      memberId: form.memberId,
      branchId,
      date: form.date,
      checkInTime: form.checkInTime.trim(),
      reason: form.reason.trim(),
      actorName: user?.name ?? 'Vice Admin',
      actorRole: 'admin',
    });
    setModalOpen(false);
    setForm({ ...form, reason: '' });
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={`${branch?.name ?? 'Branch'} Attendance`}
        title="Attendance Management"
        subtitle="Simulated biometric check-ins and audited manual corrections (every correction logs to Activity Logs)."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" /> Manual Correction
          </button>
        }
      />

      <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[13.5px] text-sky-200 flex items-center gap-2.5">
        <ShieldCheck className="h-4.5 w-4.5 text-sky-400 shrink-0" />
        Demo Mode: Biometric events are simulated for <strong>{branch?.deviceName}</strong> — no physical fingerprint scanner is connected.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Today's Check-Ins" value={todayCount} sub={branch?.name} icon={<Fingerprint className="h-5 w-5" />} />
        <KpiCard label="Filtered Records" value={branchAttendance.length} sub={`Scope: ${period}`} icon={<Fingerprint className="h-5 w-5" />} />
        <KpiCard label="Manual Corrections" value={manualCount} sub="Logged in Activity Logs" icon={<ShieldCheck className="h-5 w-5" />} />
      </div>

      <SectionCard padded={false}>
        <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search member or device..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
          </div>
          <select value={period} onChange={(e) => setPeriod(e.target.value as typeof period)} className={selectCompactCls}>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="all">All History</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[700px]">
            <thead>
              <tr>
                <th className={tableThCls}>Member</th>
                <th className={tableThCls}>Date</th>
                <th className={tableThCls}>Check-In</th>
                <th className={tableThCls}>Device</th>
                <th className={tableThCls}>Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {branchAttendance.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.025]">
                  <td className={tableTdCls}>
                    <div className="font-semibold text-white">{a.memberName}</div>
                    <div className="text-[12px] font-mono text-[#8E8E93]">{a.memberId}</div>
                  </td>
                  <td className={tableTdCls}>{formatDateDMY(a.date)}</td>
                  <td className={tableTdCls}>{a.checkInTime}</td>
                  <td className={`${tableTdCls} text-[#A0A0A0]`}>{a.device}</td>
                  <td className={tableTdCls}>
                    <StatusBadge label={a.verificationStatus} tone={a.verificationStatus === 'Verified' ? 'green' : 'amber'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={modalOpen} title="Manual Attendance Correction" subtitle="Recorded permanently in Activity Logs with your name, timestamp, and reason." onClose={() => setModalOpen(false)}>
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <Field label="Member">
            <select required className={selectCls} value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {branchMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
            </select>
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Date"><input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Check-In Time"><input required className={inputCls} placeholder="06:45 AM" value={form.checkInTime} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} /></Field>
          </div>
          <Field label="Reason for Correction (Required)">
            <textarea required rows={3} className={`${inputCls} h-auto py-3`} placeholder="e.g., Biometric reader temporarily offline during morning rush" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" className={btnPrimaryCls}>Record &amp; Audit</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
