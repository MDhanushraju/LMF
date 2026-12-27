import { useMemo, useState } from 'react';
import { Cake, Send } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { daysUntilBirthday, formatDateDMY } from '../../utils';
import { PageHeader, StatusBadge, btnPrimaryCls } from '../../components/UiPrimitives';

export function BirthdayReminders() {
  const { db, logWhatsApp } = useGms();
  const [scope, setScope] = useState<'today' | 'upcoming' | 'month'>('upcoming');
  const [wished, setWished] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);

  const rows = useMemo(() => {
    const withDays = db.members.map((m) => ({ ...m, daysAway: daysUntilBirthday(m.dob, now) }));
    if (scope === 'today') return withDays.filter((m) => m.daysAway === 0);
    if (scope === 'upcoming') return withDays.filter((m) => m.daysAway <= 14).sort((a, b) => a.daysAway - b.daysAway);
    return withDays
      .filter((m) => Number(m.dob.slice(5, 7)) === now.getMonth() + 1)
      .sort((a, b) => Number(a.dob.slice(8, 10)) - Number(b.dob.slice(8, 10)));
  }, [db.members, scope, now]);

  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;
  const trainerName = (id: string | null) =>
    id ? db.trainers.find((t) => t.id === id)?.name ?? '—' : 'Unassigned';

  const sendWish = (name: string, branchId: string) => {
    logWhatsApp({
      category: 'Birthday Wishes',
      branchScope: branchId === 'BR-KMN' ? 'BR-KMN' : 'BR-HRBR',
      recipientGroup: name,
      recipientCount: 1,
      message: `Happy Birthday ${name}! Wishing you a strong, healthy year ahead from LMF Gym.`,
    });
    setWished(`Simulated birthday wish logged for ${name}`);
    window.setTimeout(() => setWished(null), 3500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Member Retention"
        title="Birthday Reminders"
        subtitle={`${rows.length} member birthdays found in selected view.`}
        actions={
          <div className="flex gap-2">
            {([['today', "Today"], ['upcoming', 'Next 14 Days'], ['month', 'This Month']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setScope(id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-[0.12em] cursor-pointer ${
                  scope === id ? 'bg-[#E32636] text-white' : 'bg-[#202020] text-[#A0A0A0] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {wished && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-sm text-emerald-300">
          {wished}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {rows.map((m) => (
          <div key={m.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-11 w-11 rounded-xl bg-[#E32636]/15 text-[#E32636] flex items-center justify-center shrink-0">
                  <Cake className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{m.fullName}</div>
                  <div className="text-xs text-[#A0A0A0]">{m.phone}</div>
                </div>
              </div>
              <StatusBadge label={m.daysAway === 0 ? 'Today!' : `In ${m.daysAway}d`} tone={m.daysAway === 0 ? 'red' : 'amber'} />
            </div>

            <div className="text-xs text-[#D4D4D4] space-y-1">
              <div>DOB: <strong className="text-white">{formatDateDMY(m.dob)}</strong></div>
              <div>Branch: {branchName(m.branchId)}</div>
              <div>Trainer: {trainerName(m.assignedTrainerId)}</div>
            </div>

            <button type="button" onClick={() => sendWish(m.fullName, m.branchId)} className={btnPrimaryCls}>
              <Send className="h-3.5 w-3.5" /> Send Birthday Wish
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
