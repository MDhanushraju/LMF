import { useState } from 'react';
import { Shield } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { formatINR } from '../../utils';
import { PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

export function AdminSettings() {
  const { db } = useGms();
  const policy = db.settings.policy ?? { maxDiscountPercent: 10, expenseApprovalLimit: 10000, equipmentPurchaseLimit: 50000, lowStockThreshold: 5 };
  const [prefs, setPrefs] = useState({ expiry: true, approvals: true, lowStock: true, dailyReminder: true });

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <PageHeader eyebrow="Preferences" title="Vice Admin Settings" subtitle="Manage your personal notification preferences and review Owner-configured approval thresholds." />

      <SectionCard title="Personal Notification Preferences">
        <div className="space-y-3">
          {([
            ['expiry', 'Membership Expiry Reminders'],
            ['approvals', 'Owner Approval Decision Alerts'],
            ['lowStock', 'Low-Stock Product Alerts'],
            ['dailyReminder', 'Daily Closing End-of-Day Reminder'],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-center justify-between p-4 rounded-xl gms-well cursor-pointer">
              <span className="text-[14.5px] text-white">{label}</span>
              <input type="checkbox" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="h-4.5 w-4.5 accent-[#E32636]" />
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Approval Policy Limits (Read-Only)"
        subtitle="Configured by the Owner — requests exceeding these thresholds route automatically to Owner Approval."
        action={<StatusBadge label="Owner Controlled" tone="grey" />}
      >
        <div className="grid sm:grid-cols-2 gap-4 text-[14px]">
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Direct Discount Limit</div><div className="text-[20px] font-bold text-white mt-1 tabular-nums">{policy.maxDiscountPercent}%</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Direct Expense Limit</div><div className="text-[20px] font-bold text-white mt-1 tabular-nums">{formatINR(policy.expenseApprovalLimit)}</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Equipment Purchase Limit</div><div className="text-[20px] font-bold text-white mt-1 tabular-nums">{formatINR(policy.equipmentPurchaseLimit)}</div></div>
          <div className="gms-well rounded-xl p-4"><div className="text-[#8E8E93] text-[12px]">Low-Stock Alert Threshold</div><div className="text-[20px] font-bold text-white mt-1 tabular-nums">{policy.lowStockThreshold} units</div></div>
        </div>
        <div className="mt-4 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[13px] text-[#A0A0A0] flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#E32636] shrink-0" />
          Note: Demo permissions run client-side in localStorage and are structured for server-side enforcement once migrated to Express + MongoDB.
        </div>
      </SectionCard>
    </div>
  );
}
