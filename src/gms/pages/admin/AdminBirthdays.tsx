import { useMemo } from 'react';
import { Cake, MessageCircle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useBranchScope } from '../../hooks/useBranchScope';
import { daysUntilBirthday, formatDateDMY } from '../../utils';
import { PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

export function AdminBirthdays() {
  const { db, logWhatsApp } = useGms();
  const { lockedBranchId } = useBranchScope();
  const branchId = (lockedBranchId ?? 'BR-KMN') as 'BR-KMN' | 'BR-HRBR';

  const birthdays = useMemo(
    () =>
      db.members
        .filter((m) => m.branchId === branchId)
        .map((m) => ({ member: m, days: daysUntilBirthday(m.dob, new Date()) }))
        .sort((a, b) => a.days - b.days),
    [db.members, branchId]
  );

  const sentIds = new Set(
    db.whatsappLogs
      .filter((w) => w.category === 'Birthday Wishes' && w.branchScope === branchId)
      .map((w) => w.recipientGroup)
  );

  return (
    <div className="space-y-6 w-full">
      <PageHeader eyebrow="Member Engagement" title="Birthday Reminders" subtitle="Today's and upcoming birthdays for your assigned branch (simulated greetings)." />

      <SectionCard title="Branch Birthdays">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {birthdays.map(({ member, days }) => {
            const key = `${member.fullName} (${member.id})`;
            const wished = sentIds.has(key);
            return (
              <div key={member.id} className="gms-well rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="h-11 w-11 rounded-xl bg-[#E32636]/14 text-[#E32636] flex items-center justify-center">
                      <Cake className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">{member.fullName}</div>
                      <div className="text-[12.5px] text-[#8E8E93]">{formatDateDMY(member.dob)} · {member.phone}</div>
                    </div>
                  </div>
                  <StatusBadge label={days === 0 ? 'Today!' : `In ${days}d`} tone={days === 0 ? 'red' : days <= 7 ? 'amber' : 'grey'} />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    logWhatsApp({
                      category: 'Birthday Wishes',
                      branchScope: branchId,
                      recipientGroup: key,
                      recipientCount: 1,
                      message: `Happy Birthday ${member.fullName}! Wishing you strength and great health from LMF Gym.`,
                    })
                  }
                  className={`h-10 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    wished
                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                      : 'bg-[#E32636] hover:bg-[#cf1e2d] text-white'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" /> {wished ? 'Wish Logged (Simulated)' : 'Send Birthday Wish'}
                </button>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
