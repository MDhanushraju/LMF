import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Eye,
  Dumbbell,
  Users,
  UserCheck,
  UserPlus,
  MessageSquarePlus,
  Send,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import { useGms } from '../../GmsContext';
import { useTrainerScope } from '../../hooks/useTrainerScope';
import type { MemberQueryCategory, MemberQueryRecord } from '../../types';
import { calcAge, formatDateDMY, formatDateTimeDMY, todayIso } from '../../utils';
import {
  Field,
  Modal,
  PageHeader,
  SectionCard,
  SegmentedControl,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
  selectCompactCls,
  tableTdCls,
  tableThCls,
} from '../../components/UiPrimitives';

type MembersTab = 'all' | 'mine' | 'coverage' | 'queries';
const VALID_TABS: MembersTab[] = ['all', 'mine', 'coverage', 'queries'];
const QUERY_CATEGORIES: MemberQueryCategory[] = [
  'Workout Clarification',
  'Fitness Progress Concern',
  'Exercise Technique',
  'Attendance Issue',
  'Member Behaviour',
  'Training Schedule',
  'Trainer Coordination',
  'Recovery Concern',
  'Other',
];

export function TrainerMembers() {
  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as MembersTab | null;
  const tab: MembersTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'all';

  const setTab = (next: MembersTab) => {
    setParams(next === 'all' ? {} : { tab: next }, { replace: true });
  };

  const { db, createCoverageRequest, createMemberQuery, addMemberQueryResponse, updateMemberQueryStatus } = useGms();
  const { allMembers, myMembers, trainerId, trainer, getMemberRelation } = useTrainerScope();

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [trainerFilter, setTrainerFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [goalFilter, setGoalFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'lastVisit' | 'weight'>('name');

  const [covModal, setCovModal] = useState(false);
  const [covForm, setCovForm] = useState({
    memberId: myMembers[0]?.id ?? allMembers[0]?.id ?? '',
    startDate: todayIso(),
    endDate: todayIso(),
    reason: '',
  });

  const [queryModal, setQueryModal] = useState(false);
  const [queryForm, setQueryForm] = useState({
    memberId: allMembers[0]?.id ?? '',
    category: 'Workout Clarification' as MemberQueryCategory,
    title: '',
    description: '',
    priority: 'Medium' as MemberQueryRecord['priority'],
    attachmentName: '',
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const goals = useMemo(() => Array.from(new Set(allMembers.map((m) => m.fitnessGoal))), [allMembers]);
  const showPhone = db.settings.permissions.trainerCanViewPhone;
  const sourceList = tab === 'mine' ? myMembers : allMembers;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceList
      .filter((m) => {
        if (branchFilter !== 'ALL' && m.branchId !== branchFilter) return false;
        if (trainerFilter === 'UNASSIGNED' && m.assignedTrainerId) return false;
        if (trainerFilter !== 'ALL' && trainerFilter !== 'UNASSIGNED' && m.assignedTrainerId !== trainerFilter) return false;
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (goalFilter !== 'ALL' && m.fitnessGoal !== goalFilter) return false;
        if (q && !`${m.id} ${m.fullName} ${m.fitnessGoal}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'lastVisit') return b.lastVisitDate.localeCompare(a.lastVisitDate);
        if (sortBy === 'weight') return b.weightKg - a.weightKg;
        return a.fullName.localeCompare(b.fullName);
      });
  }, [sourceList, search, branchFilter, trainerFilter, statusFilter, goalFilter, sortBy]);

  const relationBadge = (memberId: string) => {
    const rel = getMemberRelation(memberId);
    if (rel === 'MY_MEMBER') return <StatusBadge label="MY MEMBER" tone="green" />;
    if (rel === 'COVERING') return <StatusBadge label="COVERING" tone="blue" />;
    if (rel === 'UNASSIGNED') return <StatusBadge label="UNASSIGNED" tone="amber" />;
    return <StatusBadge label="OTHER TRAINER" tone="grey" />;
  };

  const coverages = (db.trainerCoverages ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const queries = (db.memberQueries ?? []).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const openCovCount = coverages.filter((c) => c.status === 'Coverage Required' || c.status === 'Awaiting Assignment').length;
  const openQueryCount = queries.filter((q) => q.status === 'Open' || q.status === 'Under Review').length;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Global Training Directory"
        title="My Members"
        subtitle="Cross-trainer visibility into member training info (financials restricted). Permanent ownership stays separated from temporary coverage."
        actions={
          <>
            <button type="button" onClick={() => setQueryModal(true)} className={btnSecondaryCls}><MessageSquarePlus className="h-4 w-4 text-[#E32636]" /> Raise Query</button>
            <button type="button" onClick={() => setCovModal(true)} className={btnPrimaryCls}><UserPlus className="h-4 w-4" /> Request Coverage</button>
          </>
        }
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<MembersTab>
          layoutId="trainer-members-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: `All Members (${allMembers.length})`, value: 'all', icon: <Users className="h-4 w-4" /> },
            { label: `My Assigned (${myMembers.length})`, value: 'mine', icon: <UserCheck className="h-4 w-4" /> },
            { label: `Coverage Required (${openCovCount})`, value: 'coverage', icon: <UserPlus className="h-4 w-4" /> },
            { label: `Member Queries (${openQueryCount})`, value: 'queries', icon: <MessageSquarePlus className="h-4 w-4" /> },
          ]}
        />
      </div>

      {/* TAB A & B: ALL MEMBERS / MY ASSIGNED MEMBERS */}
      {(tab === 'all' || tab === 'mine') && (
        <SectionCard padded={false}>
          <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, ID, or goal..." className={`${inputCls} h-10 pl-10 text-[14px]`} />
            </div>
            {tab === 'all' && (
              <>
                <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className={selectCompactCls}>
                  <option value="ALL">All Branches</option>
                  {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <select value={trainerFilter} onChange={(e) => setTrainerFilter(e.target.value)} className={selectCompactCls}>
                  <option value="ALL">All Trainers</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  {db.trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </>
            )}
            <select value={goalFilter} onChange={(e) => setGoalFilter(e.target.value)} className={selectCompactCls}>
              <option value="ALL">All Goals</option>
              {goals.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectCompactCls}>
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'name' | 'lastVisit' | 'weight')} className={selectCompactCls} aria-label="Sort members">
              <option value="name">Sort: Name</option>
              <option value="lastVisit">Sort: Last Visit</option>
              <option value="weight">Sort: Weight</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className={tableThCls}>Member</th>
                  <th className={tableThCls}>Ownership</th>
                  <th className={tableThCls}>Trainer &amp; Plan</th>
                  <th className={tableThCls}>Goal &amp; Validity</th>
                  <th className={tableThCls}>Last Visit</th>
                  <th className={`${tableThCls} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-[#8E8E93]">No members match your filters.</td></tr>
                ) : rows.map((m) => {
                  const assignedTrainer = db.trainers.find((t) => t.id === m.assignedTrainerId);
                  const branchName = db.branches.find((b) => b.id === m.branchId)?.name ?? m.branchId;
                  const plan = db.workoutPlans.find((w) => w.memberId === m.id && !w.isTemplate && w.status !== 'Archived');
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.025]">
                      <td className={tableTdCls}>
                        <div className="flex items-center gap-3">
                          <span className="h-10 w-10 rounded-xl bg-[#E32636]/15 border border-[#E32636]/30 text-[#ff6b78] font-bold text-[12.5px] flex items-center justify-center shrink-0">{m.initials}</span>
                          <div className="min-w-0">
                            <div className="font-semibold text-white whitespace-nowrap">{m.fullName}</div>
                            <div className="text-[12px] text-[#8E8E93]">{m.id} · {branchName} · {calcAge(m.dob)}y{showPhone ? ` · ${m.phone}` : ''}</div>
                          </div>
                        </div>
                      </td>
                      <td className={tableTdCls}>{relationBadge(m.id)}</td>
                      <td className={tableTdCls}>
                        {assignedTrainer ? (
                          <div>
                            <div className="text-[13.5px] font-medium text-white whitespace-nowrap">{assignedTrainer.name}</div>
                            <div className="text-[11.5px] text-[#E32636]">{assignedTrainer.specialization}</div>
                          </div>
                        ) : <span className="text-[#8E8E93] text-[13px]">Unassigned</span>}
                        {plan && <div className="text-[11.5px] text-[#A0A0A0] inline-flex items-center gap-1 mt-0.5"><Dumbbell className="h-3 w-3 text-[#E32636]" /> {plan.title}</div>}
                      </td>
                      <td className={tableTdCls}>
                        <div className="text-[13.5px] text-white">{m.fitnessGoal}</div>
                        <div className="text-[12px] text-[#8E8E93] tabular-nums">{m.weightKg} → {m.targetWeightKg} kg · Till {formatDateDMY(m.expiryDate)}</div>
                      </td>
                      <td className={`${tableTdCls} text-[13px] text-[#A0A0A0] tabular-nums whitespace-nowrap`}>{formatDateDMY(m.lastVisitDate)}</td>
                      <td className={`${tableTdCls} text-right`}>
                        <Link to={`/trainer/members/${m.id}`} className="h-9 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[13px] font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Eye className="h-3.5 w-3.5" /> Profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* TAB C: COVERAGE REQUIRED */}
      {tab === 'coverage' && (
        <SectionCard
          title="Temporary Trainer Coverage"
          subtitle="Coverage requests require Vice Admin approval — temporary access automatically expires after the approved end date."
          action={<Link to="/trainer/schedule?tab=coverage" className="text-[13px] font-semibold text-[#E32636] hover:text-white inline-flex items-center gap-1">Schedule View <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          {coverages.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No coverage requests active.</div>
          ) : (
            <div className="space-y-3">
              {coverages.map((cov) => {
                const mem = db.members.find((m) => m.id === cov.memberId);
                const orig = db.trainers.find((t) => t.id === cov.originalTrainerId);
                const rep = cov.replacementTrainerId ? db.trainers.find((t) => t.id === cov.replacementTrainerId) : null;
                const expired = todayIso() > cov.endDate;
                return (
                  <div key={cov.id} className="gms-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/trainer/members/${cov.memberId}`} className="font-semibold text-white hover:text-[#E32636]">{mem?.fullName ?? cov.memberId}</Link>
                        <StatusBadge label={expired && cov.status === 'Assigned' ? 'Expired' : cov.status} tone={cov.status === 'Assigned' || cov.status === 'Completed' ? 'green' : 'amber'} />
                      </div>
                      <div className="text-[13px] text-[#A0A0A0] mt-0.5">
                        Original: <strong className="text-white">{orig?.name ?? cov.originalTrainerId}</strong> · Replacement: <strong className="text-white">{rep?.name ?? 'Awaiting Vice Admin'}</strong>
                      </div>
                      <div className="text-[12.5px] text-[#8E8E93] mt-0.5">{formatDateDMY(cov.startDate)} → {formatDateDMY(cov.endDate)} · {cov.reason}</div>
                    </div>
                    <Link to={`/trainer/members/${cov.memberId}`} className="h-9 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-[12.5px] text-white inline-flex items-center gap-1.5 shrink-0">View Training</Link>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {/* TAB D: MEMBER QUERIES */}
      {tab === 'queries' && (
        <SectionCard title="Cross-Trainer Member Queries" subtitle="Raise, respond, resolve, or escalate queries to Vice Admin. Original entries cannot be deleted by other trainers.">
          {queries.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No member queries yet.</div>
          ) : (
            <div className="space-y-4">
              {queries.map((q) => (
                <div key={q.id} className="gms-well rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white text-[15.5px]">{q.title}</span>
                        <StatusBadge label={q.priority} tone={q.priority === 'Urgent' || q.priority === 'High' ? 'red' : 'amber'} />
                        <StatusBadge label={q.status} tone={q.status === 'Resolved' || q.status === 'Closed' ? 'green' : q.status === 'Escalated' ? 'red' : 'blue'} />
                      </div>
                      <div className="text-[12.5px] text-[#8E8E93] mt-0.5">
                        Member: <Link to={`/trainer/members/${q.memberId}`} className="text-white hover:text-[#E32636]">{q.memberName}</Link> ({q.memberId}) · {q.category} · Raised by {q.createdByTrainerName} · {formatDateTimeDMY(q.createdAt)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {q.status !== 'Resolved' && q.status !== 'Closed' && (
                        <>
                          <button type="button" onClick={() => updateMemberQueryStatus(q.id, 'Resolved', 'Resolved via trainer coordination')} className="h-8 px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><CheckCircle2 className="h-3.5 w-3.5" /> Resolve</button>
                          <button type="button" onClick={() => updateMemberQueryStatus(q.id, 'Escalated', undefined, true)} className="h-8 px-2.5 rounded-lg bg-[#E32636]/15 border border-[#E32636]/35 text-[#ff6b78] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><AlertCircle className="h-3.5 w-3.5" /> Escalate</button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[13.5px] text-[#D4D4D8]">{q.description}</p>

                  {q.responses.length > 0 && (
                    <div className="pl-3 border-l-2 border-[#E32636]/40 space-y-2">
                      {q.responses.map((r) => (
                        <div key={r.id} className="text-[13px] bg-white/[0.03] rounded-lg px-3 py-2">
                          <span className="font-semibold text-white">{r.authorName}</span> <span className="text-[11.5px] text-[#8E8E93]">· {formatDateTimeDMY(r.createdAt)}</span>
                          <div className="text-[#C4C4C8] mt-0.5">{r.text}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const txt = (replyText[q.id] ?? '').trim();
                      if (!txt) return;
                      addMemberQueryResponse(q.id, { authorId: trainerId, authorName: trainer?.name ?? 'Trainer', authorRole: 'trainer', text: txt });
                      setReplyText({ ...replyText, [q.id]: '' });
                    }}
                    className="flex gap-2"
                  >
                    <input
                      placeholder="Add a response..."
                      value={replyText[q.id] ?? ''}
                      onChange={(e) => setReplyText({ ...replyText, [q.id]: e.target.value })}
                      className="flex-1 h-9 rounded-lg bg-[#0B0B0C] border border-white/10 px-3 text-[13px] text-white outline-none focus:border-[#E32636]"
                    />
                    <button type="submit" className="h-9 px-3 rounded-lg bg-[#E32636] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"><Send className="h-3.5 w-3.5" /> Reply</button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* Request Coverage Modal */}
      <Modal open={covModal} title="Request Temporary Coverage" subtitle="Vice Admin must confirm any replacement trainer — permanent ownership never changes." onClose={() => setCovModal(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mem = db.members.find((m) => m.id === covForm.memberId);
            if (!mem) return;
            createCoverageRequest({
              memberId: mem.id,
              branchId: mem.branchId,
              originalTrainerId: trainerId,
              replacementTrainerId: null,
              startDate: covForm.startDate,
              endDate: covForm.endDate,
              reason: covForm.reason.trim(),
              status: 'Coverage Required',
            });
            setCovModal(false);
            setTab('coverage');
          }}
          className="space-y-4"
        >
          <Field label="Member"><select className={selectCls} value={covForm.memberId} onChange={(e) => setCovForm({ ...covForm, memberId: e.target.value })}>{myMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date"><input type="date" required className={inputCls} value={covForm.startDate} onChange={(e) => setCovForm({ ...covForm, startDate: e.target.value })} /></Field>
            <Field label="End Date"><input type="date" required className={inputCls} value={covForm.endDate} onChange={(e) => setCovForm({ ...covForm, endDate: e.target.value })} /></Field>
          </div>
          <Field label="Reason"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={covForm.reason} onChange={(e) => setCovForm({ ...covForm, reason: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setCovModal(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Submit Request</button></div>
        </form>
      </Modal>

      {/* Raise Member Query Modal */}
      <Modal open={queryModal} title="Raise Member Query" subtitle="Linked permanently to the member profile and visible to assigned trainer & Vice Admin." onClose={() => setQueryModal(false)} maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mem = allMembers.find((m) => m.id === queryForm.memberId);
            if (!mem) return;
            createMemberQuery({
              memberId: mem.id,
              memberName: mem.fullName,
              branchId: mem.branchId,
              assignedTrainerId: mem.assignedTrainerId,
              createdByTrainerId: trainerId,
              createdByTrainerName: trainer?.name ?? 'Trainer',
              category: queryForm.category,
              title: queryForm.title.trim(),
              description: queryForm.description.trim(),
              priority: queryForm.priority,
              attachmentName: queryForm.attachmentName || undefined,
            });
            setQueryModal(false);
            setQueryForm({ ...queryForm, title: '', description: '', attachmentName: '' });
            setTab('queries');
          }}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <Field label="Member"><select className={selectCls} value={queryForm.memberId} onChange={(e) => setQueryForm({ ...queryForm, memberId: e.target.value })}>{allMembers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.id})</option>)}</select></Field>
            <Field label="Category"><select className={selectCls} value={queryForm.category} onChange={(e) => setQueryForm({ ...queryForm, category: e.target.value as MemberQueryCategory })}>{QUERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3.5">
            <Field label="Query Title"><input required className={`${inputCls} sm:col-span-2`} value={queryForm.title} onChange={(e) => setQueryForm({ ...queryForm, title: e.target.value })} /></Field>
            <Field label="Priority"><select className={selectCls} value={queryForm.priority} onChange={(e) => setQueryForm({ ...queryForm, priority: e.target.value as MemberQueryRecord['priority'] })}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></Field>
          </div>
          <Field label="Description"><textarea required rows={3} className={`${inputCls} h-auto py-3`} value={queryForm.description} onChange={(e) => setQueryForm({ ...queryForm, description: e.target.value })} /></Field>
          <Field label="Optional Attachment"><input type="file" className="w-full text-[13px] text-[#A0A0A0] pt-1" onChange={(e) => setQueryForm({ ...queryForm, attachmentName: e.target.files?.[0]?.name ?? '' })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setQueryModal(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Submit Query</button></div>
        </form>
      </Modal>
    </div>
  );
}
