import { useState } from 'react';
import { Send, Bell, CheckCheck } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, formatDateTimeDMY } from '../../utils';
import { Field, PageHeader, SectionCard, StatusBadge, btnPrimaryCls, inputCls, selectCls } from '../../components/UiPrimitives';

export function TrainerMessages() {
  const { db, sendTrainerMessage } = useGms();
  const { trainer, myMembers, myMemberIds } = useTrainerScope();
  const [toId, setToId] = useState(myMembers[0]?.id ?? '');
  const [text, setText] = useState('');

  // Private to assigned members only!
  const msgs = db.messages.filter((m) => myMemberIds.has(m.toId));

  return (
    <div className="space-y-6 w-full">
      <PageHeader eyebrow="Simulated In-App Messaging" title="Messages" subtitle="Private conversation channel strictly limited to your assigned members (ready for WhatsApp Business API)." />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard title="Send Message" className="xl:col-span-5">
          <form onSubmit={(e) => { e.preventDefault(); if (!toId || !text.trim()) return; sendTrainerMessage({ fromRole: 'trainer', fromName: trainer?.name ?? 'Coach', toId, text: text.trim() }); setText(''); }} className="space-y-4">
            <Field label="Assigned Member">
              <select className={selectCls} value={toId} onChange={(e) => setToId(e.target.value)}>
                {myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
              </select>
            </Field>
            <Field label="Message"><textarea required rows={4} className={`${inputCls} h-auto py-3`} placeholder="Workout reminder, session update, or check-in..." value={text} onChange={(e) => setText(e.target.value)} /></Field>
            <button type="submit" className={`${btnPrimaryCls} w-full`}><Send className="h-4 w-4" /> Send Message (Simulated)</button>
          </form>
        </SectionCard>
        <SectionCard title="Message History" className="xl:col-span-7">
          {msgs.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No messages sent yet.</div>
          ) : (
            <div className="space-y-3">
              {msgs.map((m) => (
                <div key={m.id} className="gms-well rounded-xl p-4">
                  <div className="flex justify-between text-[13px]"><strong className="text-white">To: {myMembers.find((x) => x.id === m.toId)?.fullName ?? m.toId}</strong><span className="text-[#8E8E93]">{formatDateTimeDMY(m.sentAt)}</span></div>
                  <p className="text-[14px] text-[#D4D4D8] mt-1.5">{m.text}</p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

export function TrainerNotifications() {
  const { db, markNotificationRead } = useGms();
  const { branchId } = useTrainerScope();
  const list = db.notifications.filter((n) => (n.roleScope === 'trainer' || n.roleScope === 'all') && (!n.branchId || n.branchId === branchId));
  const unread = list.filter((n) => !n.read);

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <PageHeader
        eyebrow="Alerts"
        title="Trainer Notifications"
        subtitle="Session bookings, leave decisions, follow-up reminders, and club announcements."
        actions={unread.length > 0 ? <button type="button" onClick={() => unread.forEach((n) => markNotificationRead(n.id))} className="text-[13.5px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"><CheckCheck className="h-4 w-4" /> Mark all read</button> : undefined}
      />
      <SectionCard title="Inbox">
        {list.length === 0 ? (
          <div className="py-10 text-center text-[#8E8E93]">All caught up!</div>
        ) : (
          <div className="space-y-3">
            {list.map((n) => (
              <div key={n.id} className={`rounded-xl p-4 border flex items-start justify-between gap-3 ${n.read ? 'gms-well' : 'bg-[#E32636]/[0.07] border-[#E32636]/30'}`}>
                <div className="flex items-start gap-3">
                  <Bell className={`h-4.5 w-4.5 mt-0.5 shrink-0 ${n.read ? 'text-[#8E8E93]' : 'text-[#E32636]'}`} />
                  <div>
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="text-[13.5px] text-[#A0A0A0] mt-0.5">{n.body}</p>
                    <div className="text-[12px] text-[#6E6E77] mt-1">{formatDateDMY(n.date)}</div>
                  </div>
                </div>
                {!n.read && <button type="button" onClick={() => markNotificationRead(n.id)} className="shrink-0"><StatusBadge label="Mark read" tone="red" /></button>}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
