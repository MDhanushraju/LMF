import { useSearchParams } from 'react-router-dom';
import { CheckSquare, BellRing, CalendarOff, Clock, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import { PageHeader, SectionCard, SegmentedControl, StatusBadge } from '../../components/UiPrimitives';
import { TrainerTasks, TrainerLeaves, TrainerSchedule } from './TrainerProductivity';
import { TrainerFollowUps } from './TrainerFollowUps';

type TaskTab = 'tasks' | 'follow-ups' | 'handovers' | 'leaves' | 'requests';
const VALID_TABS: TaskTab[] = ['tasks', 'follow-ups', 'handovers', 'leaves', 'requests'];

export function TrainerTasksPage() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as TaskTab | null;
  const tab: TaskTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'tasks';
  const { db, updateHandoverStatus } = useGms();
  const { trainer } = useTrainerScope();

  const setTab = (next: TaskTab) => {
    setParams(next === 'tasks' ? {} : { tab: next }, { replace: true });
  };

  const handovers = db.sessionHandovers ?? [];

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Daily Management"
        title="My Tasks"
        subtitle="Track daily responsibilities, member alerts & follow-ups, handover checklists, leave requests, and schedule change submissions."
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<TaskTab>
          layoutId="trainer-tasks-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Daily Tasks', value: 'tasks', icon: <CheckSquare className="h-4 w-4" /> },
            { label: 'Follow-ups & Alerts', value: 'follow-ups', icon: <BellRing className="h-4 w-4" /> },
            { label: `Handover Tasks (${handovers.filter((h) => h.status !== 'Completed').length})`, value: 'handovers', icon: <ArrowLeftRight className="h-4 w-4" /> },
            { label: 'Leave Requests', value: 'leaves', icon: <CalendarOff className="h-4 w-4" /> },
            { label: 'Schedule Requests', value: 'requests', icon: <Clock className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'tasks' && <TrainerTasks embedded />}
      {tab === 'follow-ups' && <TrainerFollowUps embedded />}
      {tab === 'handovers' && (
        <SectionCard title="Handover Checklists" subtitle="Acknowledge and accept handover checklists generated from approved leave or reassignments.">
          {handovers.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No handover tasks pending.</div>
          ) : (
            <div className="space-y-3">
              {handovers.map((h) => {
                const mem = db.members.find((m) => m.id === h.memberId);
                const orig = db.trainers.find((t) => t.id === h.originalTrainerId);
                return (
                  <div key={h.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{mem?.fullName ?? h.memberId}</span>
                        <StatusBadge label={h.status} tone={h.status === 'Accepted' || h.status === 'Completed' ? 'green' : 'amber'} />
                      </div>
                      <div className="text-[13px] text-[#A0A0A0] mt-0.5">From: {orig?.name ?? h.originalTrainerId} · {formatDateDMY(h.date)}</div>
                      <div className="text-[13px] text-[#D4D4D8] mt-1">Tasks: {h.pendingTasks}</div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {h.status === 'Awaiting Acceptance' && (
                        <button type="button" onClick={() => updateHandoverStatus(h.id, 'Accepted', trainer?.name ?? 'Trainer')} className="h-9 px-3 rounded-lg bg-[#E32636] text-white text-[12.5px] font-semibold cursor-pointer">
                          Accept Handover
                        </button>
                      )}
                      {h.status === 'Accepted' && (
                        <button type="button" onClick={() => updateHandoverStatus(h.id, 'Completed', trainer?.name ?? 'Trainer')} className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}
      {tab === 'leaves' && <TrainerLeaves embedded />}
      {tab === 'requests' && <TrainerSchedule embedded />}
    </div>
  );
}
