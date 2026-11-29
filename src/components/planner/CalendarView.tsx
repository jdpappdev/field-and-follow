import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dateKey, formatDate, fromDateKey, fullDate, startOfWeek } from '../../utils/dates';
import { PageHeader } from '../common/PageHeader';
import { usePlanner } from './usePlanner';

type CalendarViewProps = {
  selectedDate: string;
  onSelectDate: (day: string) => void;
  onOpenContact: (id: string) => void;
};

const arrowClass = 'grid size-11 place-items-center rounded-xl border border-outline bg-surface text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function CalendarView({ selectedDate, onSelectDate, onOpenContact }: CalendarViewProps) {
  const { followUps } = usePlanner();
  const today = dateKey();
  const month = fromDateKey(selectedDate);
  month.setDate(1);
  const monthKey = dateKey(month).slice(0, 7);
  const firstCell = startOfWeek(month);
  const monthEnd = new Date(month);
  monthEnd.setMonth(month.getMonth() + 1, 0);
  const lastCell = addDays(startOfWeek(monthEnd), 6);
  const days = [];
  for (let day = firstCell; day <= lastCell; day = addDays(day, 1)) days.push(dateKey(day));

  const dailyCounts = new Map<string, number>();
  for (const { day } of followUps) dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
  const selectedFollowUps = followUps.filter(({ day }) => day === selectedDate);

  function moveMonth(offset: number) {
    const nextMonth = new Date(month);
    nextMonth.setMonth(month.getMonth() + offset);
    onSelectDate(dateKey(nextMonth));
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-3 pb-28 pt-6 sm:px-6 lg:px-9 lg:pt-10">
      <PageHeader title="Calendar">
        <button
          type="button"
          onClick={() => onSelectDate(today)}
          className="min-h-11 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Today
        </button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1.24fr_1fr] lg:items-start">
        <section className="glass-card glass-card--frosted min-w-0 rounded-[26px] p-2 sm:p-4" aria-labelledby="calendar-month">
          <div className="flex items-center justify-between gap-2 px-1 py-1 sm:pb-3">
            <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} className={arrowClass}><ChevronLeft className="size-5" aria-hidden="true" /></button>
            <h2 id="calendar-month" aria-live="polite" className="text-center text-lg font-semibold text-ink sm:text-xl">
              {formatDate(dateKey(month), { month: 'long', year: 'numeric' })}
            </h2>
            <button type="button" aria-label="Next month" onClick={() => moveMonth(1)} className={arrowClass}><ChevronRight className="size-5" aria-hidden="true" /></button>
          </div>
          <div className="grid grid-cols-7 border-b border-outline py-2 text-center text-xs font-semibold text-muted">
            {days.slice(0, 7).map(day => <span key={day}>{formatDate(day, { weekday: 'short' })}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5 pt-1">
            {days.map(day => {
              const count = dailyCounts.get(day) ?? 0;
              const selected = day === selectedDate;
              const outsideMonth = !day.startsWith(monthKey);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onSelectDate(day)}
                  aria-label={`${formatDate(day, fullDate)}${count ? `, ${count} ${count === 1 ? 'follow-up' : 'follow-ups'}` : ''}`}
                  aria-pressed={selected}
                  aria-current={day === today ? 'date' : undefined}
                  className={`mx-px flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border text-sm font-medium tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper sm:mx-1 sm:min-h-12 ${selected ? 'glass-chip glass-chip--indigo text-white' : day === today ? 'border-primary/40 bg-primary/5 font-bold text-primary hover:bg-soft' : `border-transparent hover:bg-soft ${outsideMonth ? 'text-muted/85' : 'text-ink'}`}`}
                >
                  {fromDateKey(day).getDate()}
                  <span aria-hidden="true" className={`size-1.5 rounded-full ${count ? selected ? 'bg-copper-marker' : 'bg-copper' : 'bg-transparent'}`} />
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-center gap-2 border-t border-outline px-2 pt-2 text-xs text-muted">
            <span className="size-1.5 rounded-full bg-copper" aria-hidden="true" /> Scheduled follow-up
          </p>
        </section>

        <section className="glass-card glass-card--frosted min-w-0 rounded-[26px] px-4 pb-3 sm:px-5" aria-labelledby="selected-day">
          <div className="flex items-center gap-2.5 border-b border-outline py-3">
            <CalendarClock className="size-5 shrink-0 text-copper" aria-hidden="true" />
            <h2 id="selected-day" aria-live="polite" className="text-base font-semibold text-ink">
              {formatDate(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' })}
            </h2>
          </div>
          {selectedFollowUps.length ? (
            <ul className="divide-y divide-outline">
              {selectedFollowUps.map(({ person, territory, visit }) => (
                <li key={visit.id}>
                  <button
                    type="button"
                    onClick={() => onOpenContact(person.id)}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl px-1 py-2 text-left hover:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{person.name}</span>
                      {territory && <span className="block truncate text-sm text-muted">{territory}</span>}
                      {visit.remarks && <span className="line-clamp-2 wrap-anywhere text-sm text-muted">{visit.remarks}</span>}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-sm text-muted">No follow-ups scheduled for this day.</p>
          )}
        </section>
      </div>
    </main>
  );
}
