/**
 * Pure, timezone-safe attendance aggregation and streak calculations
 * for the LMF GitHub-style Activity Contribution Heatmap.
 *
 * Key invariant:
 *   - Active Day = unique calendar date (YYYY-MM-DD) with >= 1 attendance record.
 *   - Total Visits = total check-in events (same day at two branches = 1 active day, 2 visits).
 */

export interface ActivityEvent {
  id: string;
  date: string; // YYYY-MM-DD (local)
  branchId: string;
  checkInTime?: string;
}

export interface DayBucket {
  date: string;
  visits: number;
  branchIds: string[];
  times: string[];
}

export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function parseLocalDate(iso: string): Date {
  const [y, m, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
}

export function formatReadableDate(iso: string): string {
  return parseLocalDate(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function aggregateByDay(
  events: ActivityEvent[],
  branchFilter: string = 'ALL'
): Map<string, DayBucket> {
  const map = new Map<string, DayBucket>();
  for (const ev of events) {
    if (branchFilter !== 'ALL' && ev.branchId !== branchFilter) continue;
    const key = ev.date.slice(0, 10);
    const existing = map.get(key);
    if (existing) {
      existing.visits += 1;
      if (!existing.branchIds.includes(ev.branchId)) existing.branchIds.push(ev.branchId);
      if (ev.checkInTime) existing.times.push(ev.checkInTime);
    } else {
      map.set(key, {
        date: key,
        visits: 1,
        branchIds: [ev.branchId],
        times: ev.checkInTime ? [ev.checkInTime] : [],
      });
    }
  }
  return map;
}

export function computeStreaks(dayMap: Map<string, DayBucket>, todayStr: string): {
  currentStreak: number;
  longestStreak: number;
} {
  if (dayMap.size === 0) return { currentStreak: 0, longestStreak: 0 };

  const activeDates = Array.from(dayMap.keys()).sort();

  // Longest consecutive-day run
  let longest = 0;
  let run = 0;
  let prevMs: number | null = null;
  for (const iso of activeDates) {
    const ms = parseLocalDate(iso).getTime();
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prevMs = ms;
  }

  // Current streak ending today (or yesterday if member hasn't checked in yet today)
  let current = 0;
  const cursor = parseLocalDate(todayStr);
  if (!dayMap.has(toLocalIso(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dayMap.has(toLocalIso(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak: current, longestStreak: longest };
}

export function getWeeklyGrid(dayMap: Map<string, DayBucket>, todayStr: string) {
  const today = parseLocalDate(todayStr);
  const dow = today.getDay(); // 0=Sun..6=Sat
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMon);

  const days = [];
  let activeDays = 0;
  let visits = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = toLocalIso(d);
    const bucket = dayMap.get(iso) ?? null;
    if (bucket) {
      activeDays += 1;
      visits += bucket.visits;
    }
    days.push({
      iso,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday: iso === todayStr,
      bucket,
    });
  }
  return { days, activeDays, visits };
}

export function getMonthlyGrid(
  dayMap: Map<string, DayBucket>,
  year: number,
  monthIdx: number,
  todayStr: string
) {
  const firstDay = new Date(year, monthIdx, 1);
  const totalDays = new Date(year, monthIdx + 1, 0).getDate();
  const startDow = firstDay.getDay(); // 0=Sun..6=Sat
  const leadingBlanks = startDow === 0 ? 6 : startDow - 1; // Mon-first

  const cells: ({ iso: string; dayNum: number; isToday: boolean; bucket: DayBucket | null } | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);

  let activeDays = 0;
  let visits = 0;
  for (let day = 1; day <= totalDays; day++) {
    const iso = toLocalIso(new Date(year, monthIdx, day));
    const bucket = dayMap.get(iso) ?? null;
    if (bucket) {
      activeDays += 1;
      visits += bucket.visits;
    }
    cells.push({ iso, dayNum: day, isToday: iso === todayStr, bucket });
  }

  const label = firstDay.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const attendancePct = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;
  return { label, cells, activeDays, visits, totalDays, attendancePct };
}

export function getYearlyHeatmap(dayMap: Map<string, DayBucket>, year: number) {
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const startDow = jan1.getDay(); // 0=Sun..6=Sat

  // Align columns to Sun-Sat rows like GitHub
  const startCursor = new Date(jan1);
  startCursor.setDate(jan1.getDate() - startDow);

  const weeks: ({ iso: string; inYear: boolean; bucket: DayBucket | null }[])[] = [];
  const monthMarkers: { label: string; col: number }[] = [];
  const monthCounts = Array.from({ length: 12 }, (_, m) => ({
    month: new Date(year, m, 1).toLocaleDateString('en-IN', { month: 'short' }),
    activeDays: 0,
    visits: 0,
  }));

  let activeDays = 0;
  let totalVisits = 0;
  let lastMarkedMonth = -1;
  const cursor = new Date(startCursor);
  let colIdx = 0;

  while (cursor <= dec31 || cursor.getDay() !== 0) {
    const week: { iso: string; inYear: boolean; bucket: DayBucket | null }[] = [];
    for (let row = 0; row < 7; row++) {
      const inYear = cursor.getFullYear() === year;
      const iso = toLocalIso(cursor);
      const bucket = inYear ? dayMap.get(iso) ?? null : null;
      if (inYear && row === 0 && cursor.getMonth() !== lastMarkedMonth) {
        monthMarkers.push({
          label: cursor.toLocaleDateString('en-IN', { month: 'short' }),
          col: colIdx,
        });
        lastMarkedMonth = cursor.getMonth();
      }
      if (inYear && bucket) {
        activeDays += 1;
        totalVisits += bucket.visits;
        monthCounts[cursor.getMonth()].activeDays += 1;
        monthCounts[cursor.getMonth()].visits += bucket.visits;
      }
      week.push({ iso, inYear, bucket });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
    colIdx += 1;
    if (colIdx > 54) break;
  }

  const mostActiveMonth = monthCounts.reduce(
    (best, cur) => (cur.activeDays > best.activeDays ? cur : best),
    monthCounts[0]
  );
  const avgPerMonth = (activeDays / 12).toFixed(1);

  return {
    weeks,
    monthMarkers,
    activeDays,
    totalVisits,
    avgPerMonth,
    mostActiveMonth: mostActiveMonth.activeDays > 0 ? mostActiveMonth : null,
  };
}
