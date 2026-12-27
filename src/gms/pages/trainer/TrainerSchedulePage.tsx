import { useSearchParams, Link } from 'react-router-dom';
import { Calendar, History, UsersRound, Clock, UserPlus, CheckCircle2 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY, todayIso } from '../../utils';
import { PageHeader, SectionCard, SegmentedControl, StatusBadge, tableTdCls, tableThCls } from '../../components/UiPrimitives';
import { TrainerCalendar } from './TrainerCalendar';
import { TrainerSessions } from './TrainerSessions';
import { TrainerGroups } from './TrainerGroups';
import { TrainerSchedule } from './TrainerProductivity';
import { TrainerAiLab } from './TrainerAiLab';

type ScheduleTab = 'calendar' | 'sessions' | 'coverage' | 'groups' | 'availability';
const VALID_TABS: ScheduleTab[] = ['calendar', 'sessions', 'coverage', 'groups', 'availability'];

export function TrainerSchedulePage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as ScheduleTab | null;
  const tab: ScheduleTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'calendar';
  const { db, updateCoverageStatus } = useGms();
  const { trainerId, trainer } = useTrainerScope();

  const setTab = (next: ScheduleTab) => {
    setParams(next === 'calendar' ? {} : { tab: next }, { replace: true });
  };

  const coverages = db.trainerCoverages ?? [];
  const today = todayIso();

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Sessions, Coverage & Availability"
        title="Training Schedule"
        subtitle="Manage daily/weekly/monthly bookings, session completion (auto-updates PT credits), temporary trainer coverage, group classes, and shift hours."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<ScheduleTab>
          layoutId="trainer-schedule-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Calendar', value: 'calendar', icon: <Calendar className="h-4 w-4" /> },
            { label: 'Sessions & FORMFIT', value: 'sessions', icon: <History className="h-4 w-4" /> },
            { label: `Trainer Coverage (${coverages.filter((c) => c.status === 'Coverage Required').length})`, value: 'coverage', icon: <UserPlus className="h-4 w-4" /> },
            { label: 'Group Training', value: 'groups', icon: <UsersRound className="h-4 w-4" /> },
            { label: 'Availability', value: 'availability', icon: <Clock className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'calendar' && <TrainerCalendar embedded />}
      {tab === 'sessions' && (
        <div className="space-y-6">
          <TrainerSessions embedded />
          <TrainerAiLab embedded initialTab="cv" />
        </div>
      )}
      {tab === 'coverage' && (
        <div className="space-y-5">
          <SectionCard
            title="Trainer Coverage & Leave Replacements"
            subtitle="Vice Admin confirms every replacement assignment. Temporary permissions automatically expire after the approved end date."
            padded={false}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[880px]">
                <thead>
                  <tr>
                    <th className={tableThCls}>Member</th>
                    <th className={tableThCls}>Original Trainer</th>
                    <th className={tableThCls}>Replacement</th>
                    <th className={tableThCls}>Dates</th>
                    <th className={tableThCls}>Status</th>
                    <th className={`${tableThCls} text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {coverages.length === 0 ? (
                    <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No coverage entries recorded.</td></tr>
                  ) : coverages.map((cov) => {
                    const mem = db.members.find((m) => m.id === cov.memberId);
                    const orig = db.trainers.find((t) => t.id === cov.originalTrainerId);
                    const rep = cov.replacementTrainerId ? db.trainers.find((t) => t.id === cov.replacementTrainerId) : null;
                    const expired = today > cov.endDate;
                    const canComplete = cov.replacementTrainerId === trainerId && (cov.status === 'Assigned' || cov.status === 'In Progress');
                    return (
                      <tr key={cov.id} className="hover:bg-white/[0.025]">
                        <td className={tableTdCls}>
                          <Link to={`/trainer/members/${cov.memberId}`} className="font-semibold text-white hover:text-[#E32636]">{mem?.fullName ?? cov.memberId}</Link>
                          <div className="text-[12px] text-[#8E8E93]">{cov.reason}</div>
                        </td>
                        <td className={tableTdCls}>{orig?.name ?? cov.originalTrainerId}</td>
                        <td className={tableTdCls}>{rep ? <span className="text-white font-medium">{rep.name}</span> : <span className="text-amber-300 text-[13px]">Awaiting Vice Admin</span>}</td>
                        <td className={`${tableTdCls} text-[13px] tabular-nums`}>{formatDateDMY(cov.startDate)} → {formatDateDMY(cov.endDate)}</td>
                        <td className={tableTdCls}><StatusBadge label={expired && cov.status === 'Assigned' ? 'Auto-Expired' : cov.status} tone={cov.status === 'Completed' || cov.status === 'Assigned' ? 'green' : 'amber'} /></td>
                        <td className={`${tableTdCls} text-right`}>
                          {canComplete ? (
                            <button type="button" onClick={() => updateCoverageStatus(cov.id, 'Completed', trainer?.name ?? 'Trainer')} className="h-8 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                            </button>
                          ) : (
                            <span className="text-[12px] text-[#8E8E93]">{cov.approvedBy ? `Approved by ${cov.approvedBy}` : 'Pending Admin'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Suggested Available Trainers" subtitle="Ranked by branch, live availability, specialisation & session load (suggestions never auto-assign).">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.trainers.filter((t) => t.status === 'Active').map((t) => {
                const load = db.members.filter((m) => m.assignedTrainerId === t.id).length;
                const sessions = (db.trainingSessions ?? []).filter((s) => s.trainerId === t.id && s.status === 'Scheduled').length;
                return (
                  <div key={t.id} className="gms-well rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">{t.name} <span className="text-[12px] text-[#8E8E93]">({t.id})</span></div>
                      <div className="text-[12.5px] text-[#E32636]">{t.specialization}</div>
                      <div className="text-[12px] text-[#A0A0A0] mt-0.5">{db.branches.find((b) => b.id === t.branchId)?.name} · {load} assigned · {sessions} upcoming</div>
                    </div>
                    <StatusBadge label={t.availabilityStatus ?? 'Available'} tone={t.availabilityStatus === 'Available' ? 'green' : 'amber'} />
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>
      )}
      {tab === 'groups' && <TrainerGroups embedded />}
      {tab === 'availability' && <TrainerSchedule embedded />}
    </div>
  );
}
