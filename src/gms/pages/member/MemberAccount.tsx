import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Users, LifeBuoy, Bell, Settings, Send, CheckCheck, MapPin, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useAuth } from '../../AuthContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import type { SupportTicketCategory } from '../../types';
import { formatDateDMY, formatDateTimeDMY } from '../../utils';
import { Field, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, inputCls, selectCls } from '../../components/UiPrimitives';
import { RoleProfileCard } from '@/animations/MotionPrimitives';

type AccTab = 'profile' | 'trainer' | 'support' | 'notifications' | 'settings';
const VALID_TABS: AccTab[] = ['profile', 'trainer', 'support', 'notifications', 'settings'];
const TICKET_CATS: SupportTicketCategory[] = [
  'Workout Questions', 'Trainer Communication', 'Membership Issues', 'Payment Issues', 'Attendance Corrections', 'Facility Complaints', 'Equipment Issues', 'General Support',
];

export function MemberAccount() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as AccTab | null;
  const tab: AccTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'profile';
  const setTab = (next: AccTab) => setParams(next === 'profile' ? {} : { tab: next }, { replace: true });

  const { user } = useAuth();
  const { updateMember, sendTrainerMessage, createSupportTicket, markNotificationRead, setProgressPhotoConsent } = useGms();
  const { member, memberId, branch, trainer, activeReplacement, myMessages, myTickets, myNotifications, photoConsent } = useMemberScope();

  const [phone, setPhone] = useState(member?.phone ?? '');
  const [address, setAddress] = useState(member?.address ?? '');
  const [emergency, setEmergency] = useState(member?.emergencyContact ?? '');
  const [saved, setSaved] = useState(false);

  const [msgText, setMsgText] = useState('');
  const [ticketForm, setTicketForm] = useState({ category: 'General Support' as SupportTicketCategory, priority: 'Medium' as 'Low'|'Medium'|'High', description: '' });
  const [prefs, setPrefs] = useState({ workoutAlerts: true, sessionReminders: true, expiryReminders: true });

  if (!member) return null;
  const unread = myNotifications.filter((n) => !n.read);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Personal Account"
        title="My Account"
        subtitle="Manage permitted contact info, message your trainer, submit support tickets, and control privacy settings."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<AccTab>
          layoutId="member-account-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Profile', value: 'profile', icon: <User className="h-4 w-4" /> },
            { label: 'My Trainer', value: 'trainer', icon: <Users className="h-4 w-4" /> },
            { label: 'Support & Queries', value: 'support', icon: <LifeBuoy className="h-4 w-4" /> },
            { label: `Notifications${unread.length > 0 ? ` (${unread.length})` : ''}`, value: 'notifications', icon: <Bell className="h-4 w-4" /> },
            { label: 'Settings', value: 'settings', icon: <Settings className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'profile' && (
        <RoleProfileCard role="member">
        <SectionCard>
          <div className="flex items-center gap-4 pb-6 border-b border-white/[0.07]">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#E32636] to-[#9E1622] flex items-center justify-center text-xl font-bold text-white">{member.initials}</div>
            <div>
              <h2 className="text-[22px] font-bold text-white">{member.fullName}</h2>
              <div className="text-[13.5px] text-[#A0A0A0]">{member.id} · {branch?.name} · DOB {formatDateDMY(member.dob)}</div>
            </div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); updateMember(member.id, { phone, address, emergencyContact: emergency }); setSaved(true); window.setTimeout(() => setSaved(false), 2500); }} className="pt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Email (Locked)"><input disabled className={`${inputCls} opacity-60`} value={member.email} /></Field>
              <Field label="Phone"><input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              <Field label="Address"><input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
              <Field label="Emergency Contact"><input className={inputCls} value={emergency} onChange={(e) => setEmergency(e.target.value)} /></Field>
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" className={btnPrimaryCls}>Save Contact Details</button>
              {saved && <span className="text-[13.5px] text-emerald-400">Saved!</span>}
            </div>
          </form>
        </SectionCard>
        </RoleProfileCard>
      )}

      {tab === 'trainer' && (
        !trainer ? (
          <SectionCard><div className="py-10 text-center text-[#8E8E93]">No trainer currently assigned. Please contact branch administration.</div></SectionCard>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <SectionCard title="My Assigned Trainer" className="xl:col-span-5">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-[#E32636]/15 border border-[#E32636]/30 text-[#ff6b78] font-bold text-lg flex items-center justify-center">{trainer.initials}</div>
                <div>
                  <div className="text-[18px] font-bold text-white">{trainer.name}</div>
                  <div className="text-[13px] text-[#E32636]">{trainer.specialization}</div>
                  <div className="text-[12.5px] text-[#8E8E93] inline-flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5" /> {branch?.name}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <StatusBadge label={activeReplacement ? 'Temporarily Replaced' : (trainer.availabilityStatus ?? 'Available')} tone={activeReplacement ? 'blue' : 'green'} />
              </div>
              {activeReplacement && (
                <div className="mt-4 p-3.5 rounded-xl bg-sky-500/12 border border-sky-500/30 text-[13px] text-sky-200">
                  Temporary Coverage: <strong>{activeReplacement.trainer.name}</strong> ({formatDateDMY(activeReplacement.coverage.startDate)} → {formatDateDMY(activeReplacement.coverage.endDate)})
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!msgText.trim()) return;
                  sendTrainerMessage({ fromRole: 'member', fromName: member.fullName, toId: activeReplacement?.trainer.id ?? trainer.id, text: msgText.trim() });
                  setMsgText('');
                }}
                className="mt-5 pt-4 border-t border-white/[0.06] space-y-3"
              >
                <Field label="Message Trainer (Simulated In-App)"><textarea required rows={3} className={`${inputCls} h-auto py-3`} placeholder="Ask about your workout or session timing..." value={msgText} onChange={(e) => setMsgText(e.target.value)} /></Field>
                <button type="submit" className={`${btnPrimaryCls} w-full`}><Send className="h-4 w-4" /> Send Message</button>
              </form>
            </SectionCard>

            <SectionCard title="Conversation History" className="xl:col-span-7">
              {myMessages.length === 0 ? (
                <div className="py-10 text-center text-[#8E8E93]">No messages yet.</div>
              ) : (
                <div className="space-y-3">
                  {myMessages.map((m) => (
                    <div key={m.id} className="gms-well rounded-xl p-4">
                      <div className="flex justify-between text-[12.5px]"><strong className="text-white">{m.fromName}</strong><span className="text-[#8E8E93]">{formatDateTimeDMY(m.sentAt)}</span></div>
                      <p className="text-[14px] text-[#D4D4D8] mt-1">{m.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        )
      )}

      {tab === 'support' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SectionCard title="Raise Support Ticket" className="xl:col-span-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createSupportTicket({ memberId, memberName: member.fullName, branchId: member.branchId, ...ticketForm });
                setTicketForm({ category: 'General Support', priority: 'Medium', description: '' });
              }}
              className="space-y-4"
            >
              <Field label="Category"><select className={selectCls} value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as SupportTicketCategory })}>{TICKET_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Priority"><select className={selectCls} value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as 'Low'|'Medium'|'High' })}><option>Low</option><option>Medium</option><option>High</option></select></Field>
              <Field label="Description"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} /></Field>
              <button type="submit" className={`${btnPrimaryCls} w-full`}>Submit Ticket</button>
            </form>
          </SectionCard>

          <SectionCard title="My Tickets" className="xl:col-span-7">
            {myTickets.length === 0 ? (
              <div className="py-10 text-center text-[#8E8E93]">No support tickets raised yet.</div>
            ) : (
              <div className="space-y-3">
                {myTickets.map((t) => (
                  <div key={t.id} className="gms-well rounded-xl p-4 space-y-2">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <span className="font-semibold text-white">{t.category}</span>
                        <span className="text-[12px] font-mono text-[#8E8E93] ml-2">{t.id}</span>
                      </div>
                      <StatusBadge label={t.status} tone={t.status === 'Resolved' || t.status === 'Responded' ? 'green' : 'amber'} />
                    </div>
                    <p className="text-[13.5px] text-[#D4D4D8]">{t.description}</p>
                    {t.responses.map((r) => (
                      <div key={r.id} className="text-[12.5px] bg-white/[0.03] rounded-lg px-3 py-2 text-[#C4C4C8]">
                        <strong className="text-white">{r.sender}:</strong> {r.text}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === 'notifications' && (
        <SectionCard title="Notifications" action={unread.length > 0 ? <button type="button" onClick={() => unread.forEach((n) => markNotificationRead(n.id))} className="text-[13px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1 cursor-pointer"><CheckCheck className="h-4 w-4" /> Mark all read</button> : undefined}>
          {myNotifications.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">All caught up!</div>
          ) : (
            <div className="space-y-3">
              {myNotifications.map((n) => (
                <div key={n.id} className={`rounded-xl p-4 border flex items-start justify-between gap-3 ${n.read ? 'gms-well' : 'bg-[#E32636]/[0.07] border-[#E32636]/30'}`}>
                  <div>
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="text-[13.5px] text-[#A0A0A0] mt-0.5">{n.body}</p>
                    <div className="text-[12px] text-[#6E6E77] mt-1">{formatDateDMY(n.date)}</div>
                  </div>
                  {!n.read && <button type="button" onClick={() => markNotificationRead(n.id)} className="shrink-0 cursor-pointer"><StatusBadge label="Mark read" tone="red" /></button>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'settings' && (
        <div className="space-y-5 max-w-3xl">
          <SectionCard title="Privacy & Consent">
            <label className="p-4 rounded-xl gms-well flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[14px] text-white inline-flex items-center gap-2"><Lock className="h-4 w-4 text-[#E32636]" /> Share private progress photos with assigned trainer</span>
              <input type="checkbox" checked={photoConsent} onChange={(e) => setProgressPhotoConsent(memberId, e.target.checked)} className="h-4.5 w-4.5 accent-[#E32636]" />
            </label>
          </SectionCard>
          <SectionCard title="Notification Preferences">
            <div className="space-y-3">
              {([
                ['workoutAlerts', 'Workout plan updates'],
                ['sessionReminders', 'Training session reminders'],
                ['expiryReminders', 'Membership expiry reminders'],
              ] as const).map(([k, label]) => (
                <label key={k} className="p-4 rounded-xl gms-well flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-[14px] text-white">{label}</span>
                  <input type="checkbox" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="h-4.5 w-4.5 accent-[#E32636]" />
                </label>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Session Info">
            <div className="text-[13.5px] text-[#A0A0A0]">Signed in as <strong className="text-white">{user?.email}</strong> · Password change &amp; server-side session revocation require backend auth integration.</div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}
