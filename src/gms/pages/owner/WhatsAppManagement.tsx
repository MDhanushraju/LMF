import { useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import type { WhatsAppMessageLog } from '../../types';
import { formatDateTimeDMY } from '../../utils';
import { Field, PageHeader, StatusBadge, btnPrimaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

const TEMPLATES: Record<WhatsAppMessageLog['category'], string> = {
  'Birthday Wishes': 'Happy Birthday {name}! Wishing you strength and great health from LMF Gym.',
  'Membership Expiry': 'Hi {name}, your LMF membership expires soon. Renew at the front desk to keep your momentum going!',
  'Payment Reminders': 'Hello {name}, a friendly reminder regarding your pending membership balance at LMF Gym.',
  Offers: 'Special offer for LMF members! Upgrade to Yearly or PT packages this week — visit reception.',
  Announcements: 'Important update from LMF Gym: please check revised weekend timings at your branch.',
  'Inactive Member Reminders': 'We miss seeing you on the floor, {name}! Drop in this week for a quick restart session.',
};

export function WhatsAppManagement() {
  const { db, logWhatsApp } = useGms();
  const [category, setCategory] = useState<WhatsAppMessageLog['category']>('Membership Expiry');
  const [branchScope, setBranchScope] = useState<'All' | 'BR-KMN' | 'BR-HRBR'>('All');
  const [recipientGroup, setRecipientGroup] = useState('Expiring within 7 days');
  const [message, setMessage] = useState(TEMPLATES['Membership Expiry']);
  const [toast, setToast] = useState<string | null>(null);

  const estimatedCount = db.members.filter((m) => {
    if (branchScope !== 'All' && m.branchId !== branchScope) return false;
    if (recipientGroup.includes('Pending')) return m.pendingAmount > 0;
    if (recipientGroup.includes('Inactive')) return m.status === 'Inactive';
    if (recipientGroup.includes('Expired')) return m.status === 'Expired';
    return m.status === 'Active';
  }).length;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    logWhatsApp({ category, branchScope, recipientGroup, recipientCount: Math.max(1, Math.min(estimatedCount, 40)), message });
    setToast(`Simulated WhatsApp broadcast logged for ${Math.max(1, Math.min(estimatedCount, 40))} members.`);
    window.setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Member Outreach"
        title="WhatsApp Management"
        subtitle="Simulated bulk messaging desk (no real WhatsApp API calls are made in demo mode)."
      />

      {toast && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-sm text-emerald-300">
          {toast}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSend} className="lg:col-span-6 gms-card rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-white">Compose Campaign</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select
                className={selectCls}
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as WhatsAppMessageLog['category'];
                  setCategory(cat);
                  setMessage(TEMPLATES[cat]);
                }}
              >
                {Object.keys(TEMPLATES).map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Branch Scope">
              <select className={selectCls} value={branchScope} onChange={(e) => setBranchScope(e.target.value as 'All' | 'BR-KMN' | 'BR-HRBR')}>
                <option value="All">All Branches</option>
                <option value="BR-KMN">Kammanahalli</option>
                <option value="BR-HRBR">HRBR Layout</option>
              </select>
            </Field>
          </div>
          <Field label="Member Group">
            <select className={selectCls} value={recipientGroup} onChange={(e) => setRecipientGroup(e.target.value)}>
              <option>Expiring within 7 days</option>
              <option>Pending Payment Members</option>
              <option>Expired Memberships</option>
              <option>Inactive Members</option>
              <option>Active Members (All)</option>
            </select>
          </Field>
          <Field label="Message Body">
            <textarea required rows={4} className={`${inputCls} h-auto py-3`} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          <button type="submit" className={`${btnPrimaryCls} w-full h-11`}>
            <Send className="h-4 w-4" /> Send Simulated Broadcast
          </button>
        </form>

        <div className="lg:col-span-6 gms-card rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-white">Broadcast History</h2>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {db.whatsappLogs.map((w) => (
              <div key={w.id} className="gms-well p-4 rounded-xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#E32636]">
                    <MessageCircle className="h-3.5 w-3.5" /> {w.category}
                  </span>
                  <StatusBadge label={w.status} tone="green" />
                </div>
                <p className="text-sm text-[#D4D4D4]">{w.message}</p>
                <div className="text-[11px] text-[#A0A0A0] flex flex-wrap justify-between gap-2">
                  <span>{w.branchScope === 'All' ? 'All Branches' : w.branchScope} · {w.recipientGroup} ({w.recipientCount})</span>
                  <span>{formatDateTimeDMY(w.sentAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
