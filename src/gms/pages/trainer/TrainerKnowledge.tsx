import { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, FileText, Search, Video } from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import { formatDateDMY } from '../../utils';
import { PageHeader, StatusBadge, inputCls, selectCompactCls } from '../../components/UiPrimitives';

const CATEGORIES = [
  'Exercise Techniques',
  'Muscle Groups',
  'Training Guidelines',
  'Equipment Instructions',
  'Workout Templates',
  'Fitness Assessments',
  'Internal Training Videos',
  'Gym Operating Procedures',
];

export function TrainerKnowledge({ embedded = false }: { embedded?: boolean } = {}) {
  const { db, toggleKnowledgeBookmark } = useGms();
  const { trainerId } = useTrainerScope();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [savedOnly, setSavedOnly] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (db.knowledgeResources ?? []).filter((r) => {
      if (r.status !== 'Published') return false;
      if (catFilter !== 'ALL' && r.category !== catFilter) return false;
      if (savedOnly && !r.bookmarkedByTrainerIds.includes(trainerId)) return false;
      if (q && !`${r.title} ${r.description} ${r.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.knowledgeResources, search, catFilter, savedOnly, trainerId]);

  return (
    <div className="space-y-6 w-full">
      {!embedded && (
        <PageHeader
          eyebrow="Standard Resources"
          title="Trainer Knowledge Centre"
          subtitle="Coaching guides, equipment SOPs, internal videos, and assessment standards managed by administrators."
        />
      )}

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guides, SOPs, or techniques..." className={`${inputCls} h-11 pl-10 text-[14.5px]`} />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={selectCompactCls}>
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          type="button"
          onClick={() => setSavedOnly((v) => !v)}
          className={`h-11 px-4 rounded-xl border text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer ${
            savedOnly ? 'bg-[#E32636]/18 border-[#E32636] text-white' : 'bg-[#141416] border-white/[0.11] text-[#B4B4BC]'
          }`}
        >
          <Bookmark className="h-4 w-4" /> Bookmarked
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.length === 0 ? (
          <div className="gms-card rounded-2xl p-10 text-center text-[#8E8E93] md:col-span-2">No resources match your search.</div>
        ) : rows.map((r) => {
          const bookmarked = r.bookmarkedByTrainerIds.includes(trainerId);
          return (
            <div key={r.id} className="gms-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-9 w-9 rounded-xl bg-[#E32636]/14 border border-[#E32636]/25 text-[#E32636] flex items-center justify-center shrink-0">
                      {r.kind === 'Video' ? <Video className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    </span>
                    <StatusBadge label={r.category} tone="grey" />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleKnowledgeBookmark(r.id, trainerId)}
                    aria-label="Bookmark resource"
                    className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                      bookmarked ? 'bg-[#E32636]/20 border-[#E32636] text-[#E32636]' : 'bg-white/[0.04] border-white/10 text-[#8E8E93] hover:text-white'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <h3 className="text-[17px] font-semibold text-white">{r.title}</h3>
                <p className="text-[13.5px] text-[#A0A0A0] leading-relaxed">{r.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[12.5px] text-[#8E8E93]">
                <span>Added {formatDateDMY(r.dateAdded)} · {r.kind}</span>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-[#E32636] hover:text-white font-semibold inline-flex items-center gap-1">
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
