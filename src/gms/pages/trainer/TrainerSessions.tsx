import { useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import { PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

export function TrainerSessions({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, saveTrainingSession } = useGms();
  const { trainerId, myMembers } = useTrainerScope();
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});

  const sessions = (db.trainingSessions ?? [])
    .filter((s) => s.trainerId === trainerId)
    .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));

  const tone = (st: string) =>
    st === 'Completed' ? 'green' : st === 'In Progress' ? 'blue' : st === 'Cancelled' || st === 'Missed' ? 'red' : 'amber';

  return (
    <div className="space-y-6 w-full">
      {!embedded && (
        <PageHeader eyebrow="Session Workflow" title="Training Sessions & History" subtitle="Start scheduled sessions, log coaching notes, and mark sessions completed, missed, or cancelled." />
      )}

      <SectionCard title="All Sessions">
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="gms-well rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white text-[15px]">{s.workoutType} — {myMembers.find((m) => m.id === s.memberId)?.fullName ?? s.memberId}</div>
                  <div className="text-[12.5px] text-[#8E8E93]">{s.id} · {formatDateDMY(s.date)} · {s.startTime}–{s.endTime}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={s.status} tone={tone(s.status)} />
                  {s.status === 'Scheduled' && (
                    <button type="button" onClick={() => saveTrainingSession({ ...s, status: 'In Progress' })} className="h-9 px-3 rounded-lg bg-[#E32636] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"><Play className="h-3.5 w-3.5" /> Start</button>
                  )}
                  {(s.status === 'Scheduled' || s.status === 'In Progress') && (
                    <>
                      <button type="button" onClick={() => saveTrainingSession({ ...s, status: 'Completed', notes: noteInput[s.id] ?? s.notes })} className="h-9 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"><CheckCircle2 className="h-3.5 w-3.5" /> Complete</button>
                      <button type="button" onClick={() => saveTrainingSession({ ...s, status: 'Cancelled', cancelReason: noteInput[s.id] ?? 'Cancelled by trainer' })} className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[#ff6b78] text-[12.5px] inline-flex items-center gap-1 cursor-pointer"><XCircle className="h-3.5 w-3.5" /> Cancel</button>
                    </>
                  )}
                </div>
              </div>
              <input
                placeholder="Session notes or cancellation reason..."
                value={noteInput[s.id] ?? s.notes}
                onChange={(e) => setNoteInput({ ...noteInput, [s.id]: e.target.value })}
                className="w-full h-10 rounded-lg bg-[#0B0B0C] border border-white/[0.08] px-3 text-[13.5px] text-white outline-none focus:border-[#E32636]"
              />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
