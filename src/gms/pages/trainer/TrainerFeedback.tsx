import { Star, MessageSquareQuote, Lock } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import { KpiCard, PageHeader, SectionCard, StatusBadge } from '../../components/UiPrimitives';

export function TrainerFeedback({ embedded = false }: { embedded?: boolean } = {}) {
  const { db } = useGms();
  const { trainerId, myMembers } = useTrainerScope();
  const list = (db.memberFeedback ?? []).filter((f) => f.trainerId === trainerId);

  const avgOverall = list.length ? (list.reduce((s, f) => s + f.overallRating, 0) / list.length).toFixed(1) : '—';
  const avgComm = list.length ? (list.reduce((s, f) => s + f.communicationRating, 0) / list.length).toFixed(1) : '—';

  return (
    <div className="space-y-6 w-full">
      {!embedded && (
        <PageHeader
          eyebrow="Member Reviews"
          title="Session Feedback"
          subtitle="Read-only feedback submitted by members after completed sessions. Trainers cannot edit or delete feedback."
          actions={<StatusBadge label="Immutable" tone="blue" />}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Reviews" value={list.length} sub="Completed sessions" icon={<MessageSquareQuote className="h-5 w-5" />} />
        <KpiCard label="Avg Overall Rating" value={`${avgOverall} / 5`} sub="Member experience" icon={<Star className="h-5 w-5" />} />
        <KpiCard label="Avg Communication" value={`${avgComm} / 5`} sub="Coaching clarity" icon={<Star className="h-5 w-5" />} />
      </div>

      <SectionCard title="Feedback History">
        {list.length === 0 ? (
          <div className="py-10 text-center text-[#8E8E93]">No member feedback received yet.</div>
        ) : (
          <div className="space-y-3">
            {list.map((f) => (
              <div key={f.id} className="gms-well rounded-xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-white">{myMembers.find((m) => m.id === f.memberId)?.fullName ?? f.memberId}</span>
                    <span className="text-[12px] text-[#8E8E93] ml-2">Session {f.sessionId} · {formatDateDMY(f.submittedAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={f.difficulty} tone="amber" />
                    <span className="inline-flex items-center gap-1 text-[13.5px] font-bold text-amber-300">
                      <Star className="h-4 w-4 fill-amber-300" /> {f.overallRating}/5
                    </span>
                  </div>
                </div>
                <p className="text-[14px] text-[#D4D4D8]">{f.comments}</p>
                <div className="text-[12px] text-[#8E8E93] inline-flex items-center gap-1.5">
                  <Lock className="h-3 w-3" /> Session: {f.sessionRating}/5 · Communication: {f.communicationRating}/5
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
