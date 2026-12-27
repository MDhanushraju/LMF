import { useState } from 'react';
import { Save } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { Field, PageHeader, btnPrimaryCls, inputCls } from '../../components/UiPrimitives';
import { RoleProfileCard } from '@/animations/MotionPrimitives';

export function OwnerSettings() {
  const { db, updateSettings } = useGms();
  const [form, setForm] = useState(db.settings);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="System Preferences" title="Owner Settings" subtitle="Manage profile, notifications, branch preferences, and role permissions." />

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-sm text-emerald-300">
          Settings saved locally in browser storage.
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 w-full">
        <RoleProfileCard role="owner">
        <div className="gms-card rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-white">Profile &amp; Business Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Owner Name"><input type="text" className={inputCls} value={form.profileName} onChange={(e) => setForm({ ...form, profileName: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputCls} value={form.profileEmail} onChange={(e) => setForm({ ...form, profileEmail: e.target.value })} /></Field>
            <Field label="Phone"><input type="tel" className={inputCls} value={form.profilePhone} onChange={(e) => setForm({ ...form, profilePhone: e.target.value })} /></Field>
            <Field label="GST Number (Demo)"><input type="text" className={inputCls} value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} /></Field>
          </div>
        </div>
        </RoleProfileCard>

        <div className="gms-card rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-white">Notification Preferences</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {([
              ['expiryAlerts', 'Membership Expiry Alerts'],
              ['birthdayAlerts', 'Birthday Reminders'],
              ['paymentReminders', 'Pending Payment Alerts'],
              ['maintenanceAlerts', 'Maintenance Requests'],
              ['dailySummary', 'Daily Revenue Summary'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 gms-well px-4 py-3 rounded-xl cursor-pointer">
                <span className="text-sm text-white">{label}</span>
                <input
                  type="checkbox"
                  checked={form.notifications[key]}
                  onChange={(e) => setForm({ ...form, notifications: { ...form.notifications, [key]: e.target.checked } })}
                  className="h-4 w-4 accent-[#E32636]"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="gms-card rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-white">User Permissions Matrix</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {([
              ['adminCanEditPlans', 'Vice Admin can edit Membership Plans'],
              ['adminCanDeleteMembers', 'Vice Admin can deactivate Members'],
              ['adminCanViewSalaries', 'Vice Admin can view Trainer Salaries'],
              ['trainerCanViewPhone', 'Trainers can view Member phone numbers'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 gms-well px-4 py-3 rounded-xl cursor-pointer">
                <span className="text-sm text-white">{label}</span>
                <input
                  type="checkbox"
                  checked={form.permissions[key]}
                  onChange={(e) => setForm({ ...form, permissions: { ...form.permissions, [key]: e.target.checked } })}
                  className="h-4 w-4 accent-[#E32636]"
                />
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className={btnPrimaryCls}><Save className="h-4 w-4" /> Save Settings</button>
      </form>
    </div>
  );
}
