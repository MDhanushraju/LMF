import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Bell, Send, CheckCheck, AlertCircle, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, formatDateTimeDMY } from '../../utils';
import { Field, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, inputCls, selectCls, selectCompactCls } from '../../components/UiPrimitives';

type CommTab = 'messages' | 'notifications' | 'complaints';
const VALID_TABS: CommTab[] = ['messages', 'notifications', 'complaints'];

export function TrainerCommunicationPage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as CommTab | null;
  const tab: CommTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'messages';
  const { db, sendTrainerMessage, markNotificationRead } = useGms();
  const { trainer, allMembers, branchId } = useTrainerScope();

  const [toId, setToId] = useState(allMembers[0]?.id ?? '');
  const [text, setText] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const setTab = (next: CommTab) => {
    setParams(next === 'messages' ? {} : { tab: next }, { replace: true });
  };

  // Supports member conversations & trainer-to-trainer coordination
  const msgs = db.messages;
  const allNotifs = useMemo(
    () => db.notifications.filter((n) => (n.roleScope === 'trainer' || n.roleScope === 'all') && (!n.branchId || n.branchId === branchId)),
    [db.notifications, branchId]
  );
  const notifTypes = ['Unread', 'Read', 'Trainer Only', 'Club-wide'];
  const filteredNotifs = useMemo(
    () =>
      allNotifs.filter((n) => {
        if (typeFilter === 'Unread') return !n.read;
        if (typeFilter === 'Read') return n.read;
        if (typeFilter === 'Trainer Only') return n.roleScope === 'trainer';
        if (typeFilter === 'Club-wide') return n.roleScope === 'all';
        return true;
      }),
    [allNotifs, typeFilter]
  );
  const unread = allNotifs.filter((n) => !n.read);
  const complaints = db.memberComplaints ?? [];

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Communication Hub"
        title="Messages & Notifications"
        subtitle="Member & trainer-to-trainer conversations (simulated — WhatsApp Business ready), club alerts, and escalated complaints."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<CommTab>
          layoutId="trainer-comm-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Messages', value: 'messages', icon: <MessageSquare className="h-4 w-4" /> },
            { label: `Notifications${unread.length > 0 ? ` (${unread.length})` : ''}`, value: 'notifications', icon: <Bell className="h-4 w-4" /> },
            { label: `Feedback & Complaints (${complaints.length})`, value: 'complaints', icon: <AlertCircle className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'messages' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Send Message" subtitle="Member updates or trainer-to-trainer coverage coordination" className="xl:col-span-5">
            <form onSubmit={(e) => { e.preventDefault(); if (!toId || !text.trim()) return; sendTrainerMessage({ fromRole: 'trainer', fromName: trainer?.name ?? 'Coach', toId, text: text.trim() }); setText(''); }} className="space-y-4">
              <Field label="Recipient (Member or Trainer)">
                <select className={selectCls} value={toId} onChange={(e) => setToId(e.target.value)}>
                  <optgroup label="Members">
                    {allMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}
                  </optgroup>
                  <optgroup label="Fellow Trainers">
                    {db.trainers.filter((t) => t.id !== trainer?.id).map((t) => <option key={t.id} value={t.id}>{t.name} — {t.specialization}</option>)}
                  </optgroup>
                </select>
              </Field>
              <Field label="Message">
                <textarea required rows={4} className={`${inputCls} h-auto py-3`} placeholder="Workout reminder, coverage discussion, or query note..." value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
              <button type="submit" className={`${btnPrimaryCls} w-full`}><Send className="h-4 w-4" /> Send Message (Simulated)</button>
            </form>
          </SectionCard>
          <SectionCard title="Message History" className="xl:col-span-7">
            {msgs.length === 0 ? (
              <div className="py-10 text-center text-[#8E8E93]">No messages sent yet.</div>
            ) : (
              <div className="space-y-3">
                {msgs.map((m) => {
                  const target = allMembers.find((x) => x.id === m.toId)?.fullName ?? db.trainers.find((t) => t.id === m.toId)?.name ?? m.toId;
                  return (
                    <div key={m.id} className="gms-well rounded-xl p-4">
                      <div className="flex justify-between text-[13px]">
                        <strong className="text-white">To: {target}</strong>
                        <span className="text-[#8E8E93]">{formatDateTimeDMY(m.sentAt)}</span>
                      </div>
                      <p className="text-[14px] text-[#D4D4D8] mt-1.5">{m.text}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === 'notifications' && (
        <SectionCard
          title="Notifications Inbox"
          subtitle="Filter by status or scope, or mark alerts as read"
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={selectCompactCls}>
                <option value="ALL">All Types</option>
                {notifTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {unread.length > 0 && (
                <button type="button" onClick={() => unread.forEach((n) => markNotificationRead(n.id))} className="text-[13px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1.5 cursor-pointer">
                  <CheckCheck className="h-4 w-4" /> Mark all read
                </button>
              )}
            </div>
          }
        >
          {filteredNotifs.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">All caught up!</div>
          ) : (
            <div className="space-y-3">
              {filteredNotifs.map((n) => (
                <div key={n.id} className={`rounded-xl p-4 border flex items-start justify-between gap-3 ${n.read ? 'gms-well' : 'bg-[#E32636]/[0.07] border-[#E32636]/30'}`}>
                  <div className="flex items-start gap-3">
                    <Bell className={`h-4.5 w-4.5 mt-0.5 shrink-0 ${n.read ? 'text-[#8E8E93]' : 'text-[#E32636]'}`} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{n.title}</span>
                        <StatusBadge label={n.roleScope === 'all' ? 'Announcement' : 'Trainer'} tone="grey" />
                      </div>
                      <p className="text-[13.5px] text-[#A0A0A0] mt-0.5">{n.body}</p>
                      <div className="text-[12px] text-[#6E6E77] mt-1">{formatDateDMY(n.date)}</div>
                    </div>
                  </div>
                  {!n.read && (
                    <button type="button" onClick={() => markNotificationRead(n.id)} className="shrink-0 cursor-pointer">
                      <StatusBadge label="Mark read" tone="red" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'complaints' && (
        <SectionCard title="Member Feedback & Complaints" subtitle="Complaints are routed to Vice Admin. Trainers cannot edit or delete member-submitted feedback." action={<StatusBadge label="Immutable" tone="blue" />}>
          {complaints.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No complaints recorded.</div>
          ) : (
            <div className="space-y-3">
              {complaints.map((c) => (
                <div key={c.id} className="gms-well rounded-xl p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-white">{c.memberName} <span className="text-[12px] text-[#8E8E93]">· {c.category}</span></div>
                    <StatusBadge label={c.status} tone={c.status === 'Resolved' ? 'green' : 'red'} />
                  </div>
                  <p className="text-[13.5px] text-[#D4D4D8]">{c.description}</p>
                  <div className="text-[12px] text-[#8E8E93] inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Submitted {formatDateDMY(c.submittedAt)} · Routed to Vice Admin</div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
