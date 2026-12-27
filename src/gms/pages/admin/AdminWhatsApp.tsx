import { useMemo, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import type { WhatsAppMessageLog } from '../../types';
import { formatDateTimeDMY } from '../../utils';
import { Field, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function AdminWhatsApp() {
  const { db, logWhatsApp } = useGms();
  const { lockedBranchId } = useBranchScope();
  const branchId = (lockedBranchId ?? 'BR-KMN') as 'BR-KMN' | 'BR-HRBR';
  const branchMembers = useMemo(() => db.members.filter((m) => m.branchId === branchId), [db.members, branchId]);
  const logs = useMemo(() => db.whatsappLogs.filter((w) => w.branchScope === branchId), [db.whatsappLogs, branchId]);

  const [category, setCategory] = useState<WhatsAppMessageLog['category']>('Payment Reminders');
  const [recipient, setRecipient] = useState(branchMembers[0]?.fullName ?? '');
  const [message, setMessage] = useState('Hi! Friendly reminder from LMF Gym regarding your membership.');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    logWhatsApp({ category, branchScope: branchId, recipientGroup: recipient || 'Branch Members', recipientCount: 1, message });
    setMessage('');
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader eyebrow="Simulated Messaging" title="Branch WhatsApp Desk" subtitle="Demo mode — messages are logged locally and NOT actually sent until WhatsApp Business API is connected." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard title="Compose Simulated Message" className="xl:col-span-5">
          <form onSubmit={handleSend} className="space-y-4">
            <Field label="Category">
              <select className={selectCls} value={category} onChange={(e) => setCategory(e.target.value as WhatsAppMessageLog['category'])}>
                <option value="Payment Reminders">Payment Reminders</option>
                <option value="Membership Expiry">Membership Expiry</option>
                <option value="Birthday Wishes">Birthday Wishes</option>
                <option value="Announcements">Branch Announcements</option>
              </select>
            </Field>
            <Field label="Member">
              <select className={selectCls} value={recipient} onChange={(e) => setRecipient(e.target.value)}>
                {branchMembers.map((m) => <option key={m.id} value={`${m.fullName} (${m.id})`}>{m.fullName} ({m.phone})</option>)}
              </select>
            </Field>
            <Field label="Message">
              <textarea required rows={4} className={`${inputCls} h-auto py-3`} value={message} onChange={(e) => setMessage(e.target.value)} />
            </Field>
            <button type="submit" className={`${btnPrimaryCls} w-full`}><Send className="h-4 w-4" /> Log Simulated Message</button>
          </form>
        </SectionCard>

        <SectionCard title="Simulated Message History" className="xl:col-span-7">
          {logs.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No simulated messages logged yet for this branch.</div>
          ) : (
            <div className="space-y-3">
              {logs.map((l) => (
                <div key={l.id} className="p-4 rounded-xl gms-well space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 font-semibold text-white text-[14.5px]">
                      <MessageCircle className="h-4 w-4 text-emerald-400" /> {l.recipientGroup}
                    </div>
                    <StatusBadge label={l.status} tone="blue" />
                  </div>
                  <p className="text-[13.5px] text-[#C4C4C8]">{l.message}</p>
                  <div className="text-[12px] text-[#8E8E93]">{l.category} · {formatDateTimeDMY(l.sentAt)}</div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
