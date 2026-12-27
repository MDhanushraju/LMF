import { useMemo, useState } from 'react';
import { Fingerprint, RefreshCw, UserPlus, Wifi } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useGms } from '../../GmsContext';
import { formatDateDMY, formatDateTimeDMY, todayIso } from '../../utils';
import { PageHeader, StatusBadge, btnPrimaryCls, btnSecondaryCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

export function AttendanceManagement() {
  const { db, recordCheckIn, syncDevice } = useGms();
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [simMemberId, setSimMemberId] = useState(db.members[0]?.id ?? '');

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;
  const todayStr = todayIso();

  const logs = useMemo(
    () =>
      db.attendance
        .filter((a) => (branchFilter === 'ALL' ? true : a.branchId === branchFilter))
        .filter((a) => (viewMode === 'daily' ? a.date === todayStr : true))
        .slice(0, 60),
    [db.attendance, branchFilter, viewMode, todayStr]
  );

  const comparisonChart = useMemo(() => {
    const kmn = db.attendance.filter((a) => a.branchId === 'BR-KMN' && a.date === todayStr).length;
    const hrbr = db.attendance.filter((a) => a.branchId === 'BR-HRBR' && a.date === todayStr).length;
    return [
      { branch: 'Kammanahalli', today: kmn, monthlyEst: kmn * 24 },
      { branch: 'HRBR Layout', today: hrbr, monthlyEst: hrbr * 24 },
    ];
  }, [db.attendance, todayStr]);

  const handleSimScan = () => {
    const m = db.members.find((x) => x.id === simMemberId);
    if (!m) return;
    const device = db.devices.find((d) => d.branchId === m.branchId)?.name ?? 'BioScan Pro';
    recordCheckIn(m.id, device, 'Verified');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Biometric Terminals"
        title="Attendance & Devices"
        subtitle="Centralized check-in feed and simulated fingerprint terminal monitoring (no raw biometrics stored)."
        actions={
          <>
            <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectCompactCls}>
              <option value="ALL">All Branches</option>
              {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select value={viewMode} onChange={(e) => setViewMode(e.target.value as 'daily' | 'monthly' | 'yearly')} className={selectCompactCls}>
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </>
        }
      />

      {/* Simulated Fingerprint Devices */}
      <div className="grid md:grid-cols-2 gap-5">
        {db.devices.map((d) => (
          <div key={d.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-xl bg-[#E32636]/15 border border-[#E32636]/35 flex items-center justify-center text-[#E32636]">
                  <Fingerprint className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-white leading-none">{d.name}</h2>
                  <div className="text-xs text-[#A0A0A0] mt-1">{branchName(d.branchId)} · {d.model}</div>
                </div>
              </div>
              <StatusBadge label={d.status} tone="green" />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="gms-well p-3 rounded-lg">
                <div className="text-lg font-bold text-white">{d.scansToday}</div>
                <div className="text-[10px] uppercase text-[#A0A0A0]">Scans Today</div>
              </div>
              <div className="gms-well p-3 rounded-lg">
                <div className="text-xs font-mono text-white mt-1">{d.ipAddress}</div>
                <div className="text-[10px] uppercase text-[#A0A0A0] mt-1">Device IP</div>
              </div>
              <div className="gms-well p-3 rounded-lg">
                <div className="text-xs font-semibold text-white mt-1">{d.firmware}</div>
                <div className="text-[10px] uppercase text-[#A0A0A0] mt-1">Firmware</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08] text-xs text-[#A0A0A0]">
              <span className="inline-flex items-center gap-1.5"><Wifi className="h-3.5 w-3.5 text-emerald-400" />Last sync: {formatDateTimeDMY(d.lastSync)}</span>
              <button type="button" onClick={() => syncDevice(d.id)} className={btnSecondaryCls}>
                <RefreshCw className="h-3.5 w-3.5" /> Sync
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Simulate Live Scan + Branch Comparison */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 gms-card rounded-2xl p-5 space-y-4">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-white">Simulate Fingerprint Check-In</h3>
          <p className="text-xs text-[#A0A0A0]">
            Test real-time device event flow. Real hardware SDK/API will connect once device compatibility is confirmed.
          </p>
          <select value={simMemberId} onChange={(e) => setSimMemberId(e.target.value)} className={selectCls}>
            {db.members.slice(0, 60).map((m) => (
              <option key={m.id} value={m.id}>{m.fullName} — {m.id} ({branchName(m.branchId)})</option>
            ))}
          </select>
          <button type="button" onClick={handleSimScan} className={`${btnPrimaryCls} w-full`}>
            <UserPlus className="h-4 w-4" /> Trigger Simulated Check-In
          </button>
        </div>

        <div className="lg:col-span-7 gms-card rounded-2xl p-5">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-white mb-3">Branch Attendance Comparison</h3>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="branch" stroke="#A0A0A0" fontSize={12} />
                <YAxis stroke="#A0A0A0" fontSize={13} />
                <Tooltip contentStyle={{ backgroundColor: '#171717', border: '1px solid rgba(255,255,255,0.14)' }} />
                <Bar dataKey={viewMode === 'daily' ? 'today' : 'monthlyEst'} name="Check-ins" fill="#E32636" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="gms-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[780px]">
            <thead className="bg-[#171717] border-b border-white/10 text-[11px] uppercase text-[#A0A0A0]">
              <tr>
                <th className="py-3.5 px-4">Member ID</th>
                <th className="py-3.5 px-4">Member Name</th>
                <th className="py-3.5 px-4">Branch</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Check-in Time</th>
                <th className="py-3.5 px-4">Device</th>
                <th className="py-3.5 px-4">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {logs.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-mono text-xs text-[#D4D4D4]">{a.memberId}</td>
                  <td className="py-3 px-4 font-medium text-white">{a.memberName}</td>
                  <td className="py-3 px-4 text-[#D4D4D4]">{branchName(a.branchId)}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{formatDateDMY(a.date)}</td>
                  <td className="py-3 px-4 text-white">{a.checkInTime}</td>
                  <td className="py-3 px-4 text-[#A0A0A0]">{a.device}</td>
                  <td className="py-3 px-4"><StatusBadge label={a.verificationStatus} tone={a.verificationStatus === 'Verified' ? 'green' : 'amber'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
