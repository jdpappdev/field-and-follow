import type { Visit } from '../types';
import { addDays, dateKey, fromDateKey, isDateKey, startOfWeek } from './dates';

export function isVisitDuration(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function formatVisitDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder} min`;
  return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
}

export function shiftVisitMonth(month: string, offset: number): string {
  const date = fromDateKey(`${month}-01`);
  date.setMonth(date.getMonth() + offset);
  return dateKey(date).slice(0, 7);
}

export function summarizeVisitHours(visits: readonly Visit[], month: string) {
  const firstDay = fromDateKey(`${month}-01`);
  const nextMonthStart = fromDateKey(`${shiftVisitMonth(month, 1)}-01`);
  const monthEnd = dateKey(addDays(nextMonthStart, -1));
  const firstWeek = startOfWeek(firstDay);
  const minutesByWeek = new Map<string, number>();
  let total = 0;
  let missing = 0;
  for (const visit of visits) {
    const day = visit.visitedAt.split('T')[0];
    if (!day.startsWith(`${month}-`) || !isDateKey(day)) continue;
    if (!isVisitDuration(visit.durationMinutes)) {
      missing += 1;
      continue;
    }
    const weekKey = dateKey(startOfWeek(fromDateKey(day)));
    minutesByWeek.set(weekKey, (minutesByWeek.get(weekKey) ?? 0) + visit.durationMinutes);
    total += visit.durationMinutes;
  }

  const weeks = [];
  for (let week = firstWeek; week < nextMonthStart; week = addDays(week, 7)) {
    const key = dateKey(week);
    const end = dateKey(addDays(week, 6));
    weeks.push({
      start: week < firstDay ? dateKey(firstDay) : key,
      end: end > monthEnd ? monthEnd : end,
      minutes: minutesByWeek.get(key) ?? 0,
    });
  }
  return { total, missing, weeks };
}
