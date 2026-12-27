import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  CalendarCheck2,
  Activity,
  Award,
  TrendingUp,
} from 'lucide-react';
import { useGms } from '../GmsContext';
import {
  aggregateByDay,
  computeStreaks,
  formatReadableDate,
  getMonthlyGrid,
  getWeeklyGrid,
  getYearlyHeatmap,
  type ActivityEvent,
  type DayBucket,
} from '../activityStats';
import { todayIso } from '../utils';
import { SegmentedControl } from './UiPrimitives';

type ViewMode = 'weekly' | 'monthly' | 'yearly';

interface ActivityHeatmapProps {
  events: ActivityEvent[];
  title?: string;
  subtitle?: string;
  lockedBranchId?: string | null;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function intensityClass(visits: number): string {
  if (visits <= 0) return 'bg-[#18181B] border-white/[0.06] hover:border-white/25';
  if (visits === 1) return 'bg-[#6B1620] border-[#881C29] hover:border-[#E32636]';
  if (visits === 2) return 'bg-[#A51C2B] border-[#C42435] hover:border-white/60';
  return 'bg-[#E32636] border-[#ff5a69] hover:border-white shadow-[0_0_14px_-3px_rgba(227,38,54,0.8)]';
}

export function ActivityHeatmap({
  events,
  title = 'Activity Contribution Graph',
  subtitle = 'Interactive attendance heatmap across both LMF branches',
  lockedBranchId = null,
}: ActivityHeatmapProps) {
  const { db } = useGms();
  const todayStr = todayIso();
  const now = useMemo(() => new Date(), []);

  // Default to Monthly overview occupying full card width
  const [view, setView] = useState<ViewMode>('monthly');
  const [branchFilter, setBranchFilter] = useState<string>(lockedBranchId ?? 'ALL');
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [hovered, setHovered] = useState<{
    iso: string;
    bucket: DayBucket | null;
    x: number;
    y: number;
  } | null>(null);

  const effectiveBranch = lockedBranchId ?? branchFilter;
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  const dayMap = useMemo(
    () => aggregateByDay(events, effectiveBranch),
    [events, effectiveBranch]
  );

  const { currentStreak, longestStreak } = useMemo(
    () => computeStreaks(dayMap, todayStr),
    [dayMap, todayStr]
  );

  const totalActiveDays = dayMap.size;
  const totalVisits = useMemo(
    () => Array.from(dayMap.values()).reduce((s, d) => s + d.visits, 0),
    [dayMap]
  );

  const weekly = useMemo(() => getWeeklyGrid(dayMap, todayStr), [dayMap, todayStr]);
  const monthly = useMemo(
    () => getMonthlyGrid(dayMap, selectedYear, selectedMonth, todayStr),
    [dayMap, selectedYear, selectedMonth, todayStr]
  );
  const yearly = useMemo(() => getYearlyHeatmap(dayMap, selectedYear), [dayMap, selectedYear]);

  const activeRate = useMemo(() => {
    if (view === 'weekly') return Math.round((weekly.activeDays / 7) * 100);
    if (view === 'monthly') return monthly.attendancePct;
    const isCurrentYear = selectedYear === now.getFullYear();
    const startOfYear = new Date(selectedYear, 0, 1);
    const daysElapsed = isCurrentYear
      ? Math.max(1, Math.floor((now.getTime() - startOfYear.getTime()) / 86400000) + 1)
      : new Date(selectedYear, 1, 29).getMonth() === 1
      ? 366
      : 365;
    return Math.min(100, Math.round((yearly.activeDays / daysElapsed) * 100));
  }, [view, weekly.activeDays, monthly.attendancePct, yearly.activeDays, selectedYear, now]);

  const handleEnter = (
    e: React.MouseEvent<HTMLElement>,
    iso: string,
    bucket: DayBucket | null
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHovered({
      iso,
      bucket,
      x: Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130),
      y: rect.top,
    });
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(selectedYear, selectedMonth + delta, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth());
  };

  return (
    <div className="gms-card rounded-2xl p-5 sm:p-6 space-y-5 w-full relative">
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-white">
            {title}
          </h2>
          <p className="text-[13.5px] text-[#8E8E93] mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!lockedBranchId && (
            <SegmentedControl
              ariaLabel="Filter activity by branch"
              layoutId="heatmap-branch-seg"
              value={branchFilter}
              onChange={setBranchFilter}
              options={[
                { label: 'All Branches', value: 'ALL' },
                ...db.branches.map((b) => ({ label: b.name, value: b.id })),
              ]}
            />
          )}
          <SegmentedControl
            ariaLabel="Activity time view"
            layoutId="heatmap-view-seg"
            value={view}
            onChange={setView}
            options={[
              { label: 'Weekly', value: 'weekly' },
              { label: 'Monthly', value: 'monthly' },
              { label: 'Yearly', value: 'yearly' },
            ]}
          />
        </div>
      </div>

      {/* 5 Activity Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="gms-well rounded-xl p-4">
          <div className="flex items-center justify-between text-[12.5px] text-[#8E8E93]">
            <span>Active Days</span>
            <CalendarCheck2 className="h-4 w-4 text-[#E32636]" />
          </div>
          <div className="text-[26px] font-bold text-white tabular-nums mt-1">{totalActiveDays}</div>
        </div>
        <div className="gms-well rounded-xl p-4">
          <div className="flex items-center justify-between text-[12.5px] text-[#8E8E93]">
            <span>Total Visits</span>
            <Activity className="h-4 w-4 text-[#E32636]" />
          </div>
          <div className="text-[26px] font-bold text-white tabular-nums mt-1">{totalVisits}</div>
        </div>
        <div className="gms-well rounded-xl p-4">
          <div className="flex items-center justify-between text-[12.5px] text-[#8E8E93]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-[#E32636]" />
          </div>
          <div className="text-[26px] font-bold text-white tabular-nums mt-1">
            {currentStreak} <span className="text-[13px] font-medium text-[#8E8E93]">days</span>
          </div>
        </div>
        <div className="gms-well rounded-xl p-4">
          <div className="flex items-center justify-between text-[12.5px] text-[#8E8E93]">
            <span>Longest Streak</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-[26px] font-bold text-white tabular-nums mt-1">
            {longestStreak} <span className="text-[13px] font-medium text-[#8E8E93]">days</span>
          </div>
        </div>
        <div className="gms-well rounded-xl p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[12.5px] text-[#8E8E93]">
            <span>Attendance %</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-[26px] font-bold text-emerald-400 tabular-nums mt-1">{activeRate}%</div>
        </div>
      </div>

      {/* Full-Width Heatmap Canvas */}
      <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-4 sm:p-6 space-y-5 w-full">
        {/* WEEKLY VIEW */}
        {view === 'weekly' && (
          <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14.5px]">
              <span className="font-semibold text-white">Current Week (Mon – Sun)</span>
              <span className="text-[#A0A0A0]">
                <strong className="text-white">{weekly.activeDays}</strong> active{' '}
                {weekly.activeDays === 1 ? 'day' : 'days'} ·{' '}
                <strong className="text-white">{weekly.visits}</strong>{' '}
                {weekly.visits === 1 ? 'visit' : 'visits'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2.5 sm:gap-3 w-full">
              {weekly.days.map((d) => {
                const v = d.bucket?.visits ?? 0;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onMouseEnter={(e) => handleEnter(e, d.iso, d.bucket)}
                    onMouseLeave={() => setHovered(null)}
                    className={`min-h-[104px] rounded-xl border p-3 sm:p-4 flex flex-col items-center justify-between gap-2 transition-all cursor-pointer ${intensityClass(
                      v
                    )} ${d.isToday ? 'ring-2 ring-white/55' : ''}`}
                  >
                    <span className="text-[12.5px] font-medium text-white/75">{d.label}</span>
                    <span className="text-[24px] font-bold text-white tabular-nums">{d.dayNum}</span>
                    <span className="text-[12px] font-medium text-white/85">
                      {v === 0 ? 'Rest' : `${v} ${v === 1 ? 'visit' : 'visits'}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* MONTHLY VIEW (DEFAULT, FULL WIDTH) */}
        {view === 'monthly' && (
          <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[18px] font-semibold text-white">{monthly.label}</div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[#A0A0A0]">
                <span>
                  <strong className="text-white">{monthly.activeDays}</strong> active{' '}
                  {monthly.activeDays === 1 ? 'day' : 'days'}
                </span>
                <span>
                  <strong className="text-white">{monthly.visits}</strong>{' '}
                  {monthly.visits === 1 ? 'visit' : 'visits'}
                </span>
                <span>
                  Rate <strong className="text-emerald-400">{monthly.attendancePct}%</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-2.5 text-center text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-2.5 w-full">
              {monthly.cells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`blank-${idx}`} className="h-14 sm:h-16 md:h-[72px]" />;
                }
                const v = cell.bucket?.visits ?? 0;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onMouseEnter={(e) => handleEnter(e, cell.iso, cell.bucket)}
                    onMouseLeave={() => setHovered(null)}
                    className={`h-14 sm:h-16 md:h-[72px] rounded-xl border p-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${intensityClass(
                      v
                    )} ${cell.isToday ? 'ring-2 ring-white/65' : ''} ${
                      v > 0 ? 'text-white' : 'text-[#8E8E93]'
                    }`}
                  >
                    <span className="text-[15px] sm:text-[16px] font-semibold tabular-nums leading-none">
                      {cell.dayNum}
                    </span>
                    {v > 0 ? (
                      <span className="text-[10.5px] sm:text-[11px] font-medium text-white/90 leading-none">
                        {v} {v === 1 ? 'visit' : 'visits'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-white/20 leading-none hidden sm:inline">
                        —
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* YEARLY VIEW (FULL WIDTH, UNCLIPPED LABELS) */}
        {view === 'yearly' && (
          <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[18px] font-semibold text-white tabular-nums">
                {selectedYear} Overview
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[#A0A0A0]">
                <span>
                  <strong className="text-white">{yearly.activeDays}</strong> active days
                </span>
                <span>
                  <strong className="text-white">{yearly.totalVisits}</strong> visits
                </span>
                <span>
                  Avg <strong className="text-white">{yearly.avgPerMonth}</strong>/mo
                </span>
                {yearly.mostActiveMonth && (
                  <span>
                    Peak:{' '}
                    <strong className="text-[#E32636]">
                      {yearly.mostActiveMonth.month} ({yearly.mostActiveMonth.activeDays}d)
                    </strong>
                  </span>
                )}
              </div>
            </div>

            <div className="overflow-x-auto pb-1 w-full">
              <div className="w-full min-w-[780px]">
                {/* Day labels + fluid full-width columns */}
                <div className="flex gap-2.5 w-full">
                  <div className="flex flex-col justify-between pt-6 pb-0.5 text-[11px] font-medium text-[#8E8E93] w-9 shrink-0 text-right pr-1">
                    <span>Sun</span>
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                    <span>Sat</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Month row */}
                    <div
                      className="grid gap-[3px] mb-1.5 text-[11px] font-medium text-[#8E8E93]"
                      style={{ gridTemplateColumns: `repeat(${yearly.weeks.length}, minmax(0, 1fr))` }}
                    >
                      {yearly.weeks.map((_, wIdx) => {
                        const marker = yearly.monthMarkers.find((mk) => mk.col === wIdx);
                        return (
                          <div key={wIdx} className="h-4 overflow-visible whitespace-nowrap">
                            {marker ? marker.label : ''}
                          </div>
                        );
                      })}
                    </div>

                    {/* Squares grid filling 100% width */}
                    <div
                      className="grid gap-[3px] w-full"
                      style={{ gridTemplateColumns: `repeat(${yearly.weeks.length}, minmax(0, 1fr))` }}
                    >
                      {yearly.weeks.map((week, wIdx) => (
                        <div key={wIdx} className="flex flex-col gap-[3px]">
                          {week.map((cell) =>
                            cell.inYear ? (
                              <button
                                key={cell.iso}
                                type="button"
                                aria-label={`${cell.iso}: ${cell.bucket?.visits ?? 0} visits`}
                                onMouseEnter={(e) => handleEnter(e, cell.iso, cell.bucket)}
                                onMouseLeave={() => setHovered(null)}
                                className={`aspect-square w-full rounded-[3px] border transition-transform hover:scale-125 cursor-pointer ${intensityClass(
                                  cell.bucket?.visits ?? 0
                                )} ${cell.iso === todayStr ? 'ring-1 ring-white/85' : ''}`}
                              />
                            ) : (
                              <div key={cell.iso} className="aspect-square w-full" />
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Navigation Bar: Year & Month Switcher + Legend */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3.5">
          {/* Month & Year Controls */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Year Switcher */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedYear((y) => y - 1)}
                aria-label="Previous year"
                className="h-9 w-9 rounded-lg bg-[#1C1C1E] border border-white/[0.1] hover:border-[#E32636] flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-[15px] font-semibold text-white min-w-[60px] text-center tabular-nums">
                {selectedYear}
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear((y) => y + 1)}
                aria-label="Next year"
                className="h-9 w-9 rounded-lg bg-[#1C1C1E] border border-white/[0.1] hover:border-[#E32636] flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {view === 'monthly' && (
                <div className="flex items-center gap-1 ml-2 pl-3 border-l border-white/[0.1]">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    className="h-9 px-3 rounded-lg bg-[#1C1C1E] border border-white/[0.1] hover:border-[#E32636] text-[12.5px] font-medium text-[#D4D4D8] hover:text-white cursor-pointer"
                  >
                    Prev Month
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    className="h-9 px-3 rounded-lg bg-[#1C1C1E] border border-white/[0.1] hover:border-[#E32636] text-[12.5px] font-medium text-[#D4D4D8] hover:text-white cursor-pointer"
                  >
                    Next Month
                  </button>
                </div>
              )}
            </div>

            {/* Quick 12-Month Pill Selector */}
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 flex-1 max-w-3xl">
              {MONTH_SHORT.map((mLabel, idx) => {
                const isSelected = view === 'monthly' && selectedMonth === idx;
                return (
                  <button
                    key={mLabel}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(idx);
                      if (view !== 'monthly') setView('monthly');
                    }}
                    className={`h-8 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E32636] border-[#E32636] text-white font-semibold'
                        : 'bg-[#18181B] border-white/[0.07] text-[#9B9BA4] hover:text-white hover:border-white/25'
                    }`}
                  >
                    {mLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#8E8E93]">
            <span>
              1 active day = ≥ 1 check-in. Visiting both branches on the same date counts as 1 active day, 2 visits.
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span>Less</span>
              <span className="h-3.5 w-3.5 rounded-[3px] border bg-[#18181B] border-white/[0.08]" />
              <span className="h-3.5 w-3.5 rounded-[3px] border bg-[#6B1620] border-[#881C29]" />
              <span className="h-3.5 w-3.5 rounded-[3px] border bg-[#A51C2B] border-[#C42435]" />
              <span className="h-3.5 w-3.5 rounded-[3px] border bg-[#E32636] border-[#ff5a69]" />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hovered && (
        <div
          className="fixed z-[70] pointer-events-none -translate-x-1/2 -translate-y-full -mt-2.5 bg-[#1C1C1E] border border-white/[0.16] rounded-xl px-3.5 py-2.5 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.95)] min-w-[200px]"
          style={{ left: hovered.x, top: hovered.y }}
        >
          <div className="text-[13px] font-semibold text-white">
            {formatReadableDate(hovered.iso)}
          </div>
          {hovered.bucket ? (
            <div className="mt-1 space-y-0.5 text-[12.5px] text-[#D4D4D8]">
              <div className="text-emerald-400 font-medium">
                Attended · {hovered.bucket.visits}{' '}
                {hovered.bucket.visits === 1 ? 'visit' : 'visits'}
              </div>
              <div>
                Branch:{' '}
                <span className="text-white">
                  {hovered.bucket.branchIds.map(branchName).join(', ')}
                </span>
              </div>
              {hovered.bucket.times.length > 0 && (
                <div>
                  Time: <span className="text-white">{hovered.bucket.times.join(', ')}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-1 text-[12.5px] text-[#8E8E93]">No attendance recorded</div>
          )}
        </div>
      )}
    </div>
  );
}
