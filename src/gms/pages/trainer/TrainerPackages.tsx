import { PackageCheck, AlertTriangle, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { KpiCard, PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

export function TrainerPackages() {
  const { db } = useGms();
  const { trainerId, myMembers } = useTrainerScope();
  const today = todayIso();
  const lowThreshold = db.alertThresholds?.ptLowRemaining ?? 3;

  const packages = (db.trainingPackages ?? []).filter((p) => p.trainerId === trainerId);
  const nearlyDone = packages.filter((p) => p.purchasedSessions - p.completedSessions <= lowThreshold && p.purchasedSessions - p.completedSessions > 0);
  const expired = packages.filter((p) => p.expiryDate < today || p.status === 'Expired');

  const tone = (s: string) => (s === 'Active' ? 'green' : s === 'Nearly Completed' ? 'amber' : s === 'Expired' ? 'red' : 'blue');

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Session Credits"
        title="Personal Training Packages"
        subtitle="Remaining sessions automatically deduct when an assigned training session is marked Completed."
        actions={<StatusBadge label="Read-Only Quantities" tone="grey" />}
      />

      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
        <Lock className="h-4 w-4 text-[#E32636] shrink-0" />
        Trainers can monitor remaining sessions and expiry alerts but cannot modify pricing, payments, or purchased session quantities.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Active Packages" value={packages.filter((p) => p.status === 'Active' || p.status === 'Nearly Completed').length} sub="Assigned members" icon={<PackageCheck className="h-5 w-5" />} />
        <KpiCard label="Low Remaining" value={nearlyDone.length} sub={`≤ ${lowThreshold} sessions left`} icon={<AlertTriangle className="h-5 w-5" />} accent={nearlyDone.length > 0} />
        <KpiCard label="Expired Packages" value={expired.length} sub="Follow up with reception" icon={<AlertTriangle className="h-5 w-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {packages.length === 0 ? (
          <SectionCard className="lg:col-span-2"><div className="py-10 text-center text-[#8E8E93]">No PT packages assigned yet.</div></SectionCard>
        ) : packages.map((pkg) => {
          const mem = myMembers.find((m) => m.id === pkg.memberId);
          const remaining = Math.max(0, pkg.purchasedSessions - pkg.completedSessions);
          const pct = pkg.purchasedSessions > 0 ? Math.round((pkg.completedSessions / pkg.purchasedSessions) * 100) : 0;
          return (
            <SectionCard key={pkg.id} title={pkg.name} subtitle={`${mem?.fullName ?? pkg.memberId} · ${pkg.id}`} action={<StatusBadge label={pkg.status} tone={tone(pkg.status)} />}>
              <div className="grid grid-cols-3 gap-3 text-center mb-4">
                <div className="gms-well rounded-xl p-3"><div className="text-[11.5px] text-[#8E8E93]">Purchased</div><div className="text-[22px] font-bold text-white tabular-nums">{pkg.purchasedSessions}</div></div>
                <div className="gms-well rounded-xl p-3"><div className="text-[11.5px] text-[#8E8E93]">Completed</div><div className="text-[22px] font-bold text-emerald-400 tabular-nums">{pkg.completedSessions}</div></div>
                <div className="gms-well rounded-xl p-3"><div className="text-[11.5px] text-[#8E8E93]">Remaining</div><div className={`text-[22px] font-bold tabular-nums ${remaining <= lowThreshold ? 'text-[#ff6b78]' : 'text-white'}`}>{remaining}</div></div>
              </div>
              <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden mb-3">
                <div className={`h-full rounded-full ${remaining <= lowThreshold ? 'bg-[#E32636]' : 'bg-emerald-400'}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap justify-between text-[12.5px] text-[#8E8E93]">
                <span>Start: {formatDateDMY(pkg.startDate)}</span>
                <span>Expires: <strong className="text-white">{formatDateDMY(pkg.expiryDate)}</strong></span>
              </div>
            </SectionCard>
          );
        })}
      </div>
    </div>
  );
}
