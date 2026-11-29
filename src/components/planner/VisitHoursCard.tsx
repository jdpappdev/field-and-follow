import { useState } from 'react';
import { ChartNoAxesColumn } from 'lucide-react';
import type { Visit } from '../../types';
import { dateKey, formatDate } from '../../utils/dates';
import { formatVisitDuration, summarizeVisitHours } from '../../utils/visitHours';
import { VisitHoursMonthPicker } from './VisitHoursMonthPicker';

const shortDate = { month: 'short', day: 'numeric' } as const;

function formatWeekRange({ start, end }: { start: string; end: string }): string {
  const first = formatDate(start, shortDate);
  return start === end ? first : `${first} – ${formatDate(end, shortDate)}`;
}

export function VisitHoursCard({ visits }: { visits: readonly Visit[] }) {
  const [month, setMonth] = useState(() => dateKey().slice(0, 7));
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);
  const { total, missing, weeks } = summarizeVisitHours(visits, month);
  const maxMinutes = Math.max(...weeks.map(week => week.minutes));
  const selected = weeks.find(week => week.start === selectedWeek);

  function changeMonth(nextMonth: string) {
    setMonth(nextMonth);
    setSelectedWeek(null);
  }

  return (
    <section aria-labelledby="visit-hours-title" className="glass-card glass-card--frosted min-w-0 rounded-[26px] p-4 sm:p-5">
      <h2 id="visit-hours-title" className="mb-3 flex items-center gap-2 text-base font-semibold text-ink sm:text-lg">
        <ChartNoAxesColumn className="size-5 shrink-0 text-copper" aria-hidden="true" /> Visit Hours
      </h2>
      <VisitHoursMonthPicker month={month} onChange={changeMonth} />
      <div className="mb-4 mt-3" aria-live="polite">
        <p className="text-sm text-muted">Monthly total</p>
        <p className="mt-0.5 break-words text-[2rem] font-semibold leading-tight tracking-tight text-primary tabular-nums sm:text-4xl">
          {formatVisitDuration(total)}
        </p>
      </div>

      {total > 0 ? (
        <>
          <p className="mb-1 text-xs font-medium text-muted">Time by week</p>
          <div className="flex items-end gap-1" role="group" aria-label="Weekly visit hours">
            {weeks.map(week => {
              const isSelected = week.start === selectedWeek;
              const startDay = Number(week.start.slice(-2));
              const label = week.start === week.end ? startDay : `${startDay}–${Number(week.end.slice(-2))}`;
              const height = week.minutes > 0 ? `${Math.max(4, (week.minutes / maxMinutes) * 100)}%` : '0';
              return (
                <button
                  key={week.start}
                  type="button"
                  aria-label={`${formatWeekRange(week)}, ${formatVisitDuration(week.minutes)}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedWeek(week.start)}
                  className={`flex min-w-0 flex-1 flex-col items-center rounded-lg px-1 pt-2 text-primary hover:bg-primary/8 focus-visible:outline-2 focus-visible:outline-primary ${isSelected ? 'bg-primary/10' : ''}`}
                >
                  <span aria-hidden="true" className="flex h-20 w-full items-end justify-center border-b border-outline">
                    <span className={`w-full max-w-8 rounded-t-md ${isSelected ? 'bg-copper shadow-[inset_0_2px_0_#ffffff42]' : 'visit-hours-bar'}`} style={{ height }} />
                  </span>
                  <span aria-hidden="true" className="py-1.5 text-[10px] font-medium tabular-nums">{label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 min-h-5 text-xs text-muted" aria-live="polite">
            {selected
              ? `${formatWeekRange(selected)} · ${formatVisitDuration(selected.minutes)}`
              : 'Tap a week for its exact total.'}
          </p>
        </>
      ) : <p className="text-sm text-muted">No visit time recorded for this month.</p>}
      {missing > 0 && (
        <p className="mt-2 text-xs text-muted">
          {missing} {missing === 1 ? 'visit has' : 'visits have'} no time recorded.
        </p>
      )}
    </section>
  );
}
