import { useMemo, useState } from 'react';
import { Scale, TrendingUp, Target, Camera, FileText, Plus, Printer, Lock } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useGms } from '../../GmsContext';
import { useMemberScope } from '../../hooks/useMemberScope';
import { formatDateDMY, todayIso } from '../../utils';
import { Field, Modal, PageHeader, SectionCard, SegmentedControl, StatusBadge, btnPrimaryCls, btnSecondaryCls, inputCls } from '../../components/UiPrimitives';

type ProgTab = 'metrics' | 'charts' | 'goals' | 'photos' | 'reports';
const TOOLTIP = { backgroundColor: '#161618', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', color: '#fff' };

export function MemberProgress() {
  const { db, addSelfMeasurement, addProgressPhoto, setProgressPhotoConsent } = useGms();
  const { memberId, member, myAssessments, mySelfMeasurements, myProgress, myGoals, photoConsent } = useMemberScope();
  const [tab, setTab] = useState<ProgTab>('metrics');
  const [range, setRange] = useState<'30d' | '90d' | 'all'>('all');
  const [mOpen, setMOpen] = useState(false);
  const [pOpen, setPOpen] = useState(false);
  const [mForm, setMForm] = useState({ weightKg: String(member?.weightKg ?? 75), waist: '', chest: '', arm: '', note: '' });
  const [photoData, setPhotoData] = useState('');
  const [photoNote, setPhotoNote] = useState('');

  const weightSeries = useMemo(() => {
    const now = new Date(`${todayIso()}T00:00:00`).getTime();
    return myProgress
      .filter((p) => {
        if (range === 'all') return true;
        const days = (now - new Date(`${p.date}T00:00:00`).getTime()) / 86400000;
        return range === '30d' ? days <= 30 : days <= 90;
      })
      .map((p) => ({ date: formatDateDMY(p.date).slice(0, 5), weight: p.weightKg }));
  }, [myProgress, range]);

  const photos = myProgress.filter((p) => p.photoUrl);
  const savedReports = (db.progressReports ?? []).filter((r) => r.memberId === memberId);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Personal Analytics"
        title="My Progress"
        subtitle="Track trainer-recorded assessments separately from your self-reported entries, view real charts, goals, and private progress photos."
        actions={<button type="button" onClick={() => setMOpen(true)} className={btnPrimaryCls}><Plus className="h-4 w-4" /> Log Measurement</button>}
      />

      <div className="overflow-x-auto pb-1">
        <SegmentedControl<ProgTab>
          layoutId="member-progress-tab"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Body Metrics', value: 'metrics', icon: <Scale className="h-4 w-4" /> },
            { label: 'Progress Charts', value: 'charts', icon: <TrendingUp className="h-4 w-4" /> },
            { label: 'Fitness Goals', value: 'goals', icon: <Target className="h-4 w-4" /> },
            { label: 'Photos (Private)', value: 'photos', icon: <Camera className="h-4 w-4" /> },
            { label: 'Reports', value: 'reports', icon: <FileText className="h-4 w-4" /> },
          ]}
        />
      </div>

      {tab === 'metrics' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <SectionCard title="Trainer-Recorded Assessments" subtitle="Historical official check-ins (never overwritten)">
            {myAssessments.length === 0 ? (
              <div className="py-8 text-center text-[#8E8E93]">No trainer assessments yet.</div>
            ) : (
              <div className="space-y-3">
                {myAssessments.map((a) => (
                  <div key={a.id} className="gms-well rounded-xl p-4">
                    <div className="flex justify-between font-semibold text-white"><span>{formatDateDMY(a.date)}</span><StatusBadge label="Trainer" tone="blue" /></div>
                    <div className="text-[13.5px] text-[#D4D4D8] mt-1">{a.weightKg} kg · {a.heightCm} cm · Chest {a.measurements.chest} cm · Waist {a.measurements.waist} cm</div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Self-Reported Measurements" subtitle="Personal entries logged by you">
            {mySelfMeasurements.length === 0 ? (
              <div className="py-8 text-center text-[#8E8E93]">Click <strong>Log Measurement</strong> to add a self-reported weigh-in.</div>
            ) : (
              <div className="space-y-3">
                {mySelfMeasurements.map((s) => (
                  <div key={s.id} className="gms-well rounded-xl p-4">
                    <div className="flex justify-between font-semibold text-white"><span>{formatDateDMY(s.date)}</span><StatusBadge label="Member-Entered" tone="grey" /></div>
                    <div className="text-[13.5px] text-[#D4D4D8] mt-1">{s.weightKg} kg{s.waist ? ` · Waist ${s.waist} cm` : ''}{s.chest ? ` · Chest ${s.chest} cm` : ''}</div>
                    {s.note && <div className="text-[12.5px] text-[#8E8E93] mt-0.5">{s.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === 'charts' && (
        <SectionCard
          title="Weight Progression (kg)"
          action={
            <SegmentedControl<'30d' | '90d' | 'all'>
              layoutId="member-chart-range"
              value={range}
              onChange={setRange}
              options={[{ label: '30 Days', value: '30d' }, { label: '3 Months', value: '90d' }, { label: 'All Time', value: 'all' }]}
            />
          }
        >
          {weightSeries.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-[#8E8E93]">No weight data in this range.</div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightSeries}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="#8E8E93" fontSize={12} />
                  <YAxis domain={['auto', 'auto']} stroke="#8E8E93" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP} />
                  <Line type="monotone" dataKey="weight" stroke="#E32636" strokeWidth={2.5} dot={{ r: 4, fill: '#E32636' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'goals' && (
        <SectionCard title="Fitness Goals" subtitle="Estimates are coaching guides — never guaranteed outcomes.">
          {myGoals.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">Ask your trainer to set structured goals during your next check-in.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myGoals.map((g) => {
                const span = g.targetValue - g.startValue;
                const pct = span === 0 ? 100 : Math.max(0, Math.min(100, Math.round(((g.currentValue - g.startValue) / span) * 100)));
                return (
                  <div key={g.id} className="gms-well rounded-xl p-4 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E32636]">{g.category}</div>
                        <div className="font-semibold text-white text-[15.5px]">{g.name}</div>
                      </div>
                      <StatusBadge label={g.status} tone="amber" />
                    </div>
                    <div className="flex justify-between text-[13px] text-[#A0A0A0] tabular-nums">
                      <span>Start: {g.startValue} {g.unit}</span>
                      <span className="text-white font-semibold">Now: {g.currentValue} {g.unit}</span>
                      <span>Target: {g.targetValue} {g.unit}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden"><div className="h-full bg-[#E32636]" style={{ width: `${pct}%` }} /></div>
                    <div className="text-[12px] text-[#8E8E93]">{pct}% complete · Target {formatDateDMY(g.targetDate)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'photos' && (
        <SectionCard
          title="Private Progress Photographs"
          subtitle="Private by default — never displayed publicly. You control optional trainer viewing consent."
          action={<button type="button" onClick={() => setPOpen(true)} className={btnSecondaryCls}><Plus className="h-4 w-4" /> Upload Photo</button>}
        >
          <label className="mb-5 p-4 rounded-xl gms-well flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-[14px] text-white inline-flex items-center gap-2"><Lock className="h-4 w-4 text-[#E32636]" /> Allow my assigned trainer to view private progress photos</span>
            <input type="checkbox" checked={photoConsent} onChange={(e) => setProgressPhotoConsent(memberId, e.target.checked)} className="h-4.5 w-4.5 accent-[#E32636]" />
          </label>
          {photos.length === 0 ? (
            <div className="py-10 text-center text-[#8E8E93]">No private progress photos uploaded yet.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {photos.map((p) => (
                <div key={p.id} className="gms-well rounded-xl overflow-hidden">
                  <img src={p.photoUrl} alt="Progress" className="h-44 w-full object-cover" />
                  <div className="p-3 text-[12.5px]"><div className="text-white font-semibold">{formatDateDMY(p.date)} · {p.weightKg} kg</div><div className="text-[#8E8E93]">{p.note}</div></div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'reports' && (
        <SectionCard title="Fitness Reports" action={<button type="button" onClick={() => window.print()} className={btnSecondaryCls}><Printer className="h-4 w-4" /> Export PDF</button>}>
          {savedReports.length === 0 ? (
            <div className="py-8 text-center text-[#8E8E93]">Approved trainer progress reports will appear here automatically.</div>
          ) : (
            <div className="space-y-3">
              {savedReports.map((r) => (
                <div key={r.id} className="gms-well rounded-xl p-4 space-y-1.5">
                  <div className="flex justify-between items-center gap-2"><span className="font-semibold text-white">{r.title}</span><StatusBadge label={r.status} tone="green" /></div>
                  <p className="text-[13.5px] text-[#C4C4C8] whitespace-pre-line">{r.summary}</p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      <Modal open={mOpen} title="Log Self-Reported Measurement" onClose={() => setMOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); addSelfMeasurement({ memberId, date: todayIso(), weightKg: Number(mForm.weightKg) || 75, waist: mForm.waist ? Number(mForm.waist) : undefined, chest: mForm.chest ? Number(mForm.chest) : undefined, arm: mForm.arm ? Number(mForm.arm) : undefined, note: mForm.note }); setMOpen(false); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Weight (kg)"><input type="number" step="0.1" required className={inputCls} value={mForm.weightKg} onChange={(e) => setMForm({ ...mForm, weightKg: e.target.value })} /></Field>
            <Field label="Waist (cm)"><input type="number" step="0.1" className={inputCls} value={mForm.waist} onChange={(e) => setMForm({ ...mForm, waist: e.target.value })} /></Field>
            <Field label="Chest (cm)"><input type="number" step="0.1" className={inputCls} value={mForm.chest} onChange={(e) => setMForm({ ...mForm, chest: e.target.value })} /></Field>
            <Field label="Arm (cm)"><input type="number" step="0.1" className={inputCls} value={mForm.arm} onChange={(e) => setMForm({ ...mForm, arm: e.target.value })} /></Field>
          </div>
          <Field label="Note"><input className={inputCls} value={mForm.note} onChange={(e) => setMForm({ ...mForm, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setMOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Entry</button></div>
        </form>
      </Modal>

      <Modal open={pOpen} title="Upload Private Progress Photo" onClose={() => setPOpen(false)} maxWidth="max-w-md">
        <form onSubmit={(e) => { e.preventDefault(); if (!photoData || !member) return; addProgressPhoto(memberId, member.weightKg, photoNote || 'Private photo', photoData, photoConsent); setPOpen(false); setPhotoData(''); setPhotoNote(''); }} className="space-y-4">
          <Field label="Select Image">
            <input type="file" accept="image/*" required className="w-full text-[13px] text-[#A0A0A0] pt-2" onChange={(e) => { const f = e.target.files?.[0]; if (!f || f.size > 1_500_000) return; const r = new FileReader(); r.onload = () => typeof r.result === 'string' && setPhotoData(r.result); r.readAsDataURL(f); }} />
          </Field>
          <Field label="Note"><input className={inputCls} value={photoNote} onChange={(e) => setPhotoNote(e.target.value)} /></Field>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setPOpen(false)} className={btnSecondaryCls}>Cancel</button><button type="submit" className={btnPrimaryCls}>Save Privately</button></div>
        </form>
      </Modal>
    </div>
  );
}
