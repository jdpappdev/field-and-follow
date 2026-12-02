import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ChartNoAxesColumn, Clock3, ContactRound, Pencil, Plus, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { StandaloneHoursEntry } from '../../types';
import { dateKey, formatDate, fromDateKey, isDateKey, startOfWeek } from '../../utils/dates';
import { formatVisitDuration, isVisitDuration, summarizeHours } from '../../utils/visitHours';
import { StandaloneHoursDialog } from './StandaloneHoursDialog';
import { VisitHoursMonthPicker } from './VisitHoursMonthPicker';

const shortDate = { month: 'short', day: 'numeric' } as const;

type WeekEntry = {
  key: string;
  date: string;
  title: string;
  minutes: number;
  entry?: StandaloneHoursEntry;
};

function formatWeekRange({ start, end }: { start: string; end: string }): string {
  const first = formatDate(start, shortDate);
  return start === end ? first : `${first} – ${formatDate(end, shortDate)}`;
}

function WeekHoursDialog({
  week,
  entries,
  onEdit,
  onDismiss,
}: {
  week: { start: string; end: string; minutes: number };
  entries: WeekEntry[];
  onEdit: (entry: StandaloneHoursEntry) => void;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const dateId = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={dateId}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onClick={(event) => {
        const element = event.currentTarget;
        if ('closedBy' in HTMLDialogElement.prototype || event.target !== element) return;
        const { left, right, top, bottom } = element.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onDismiss();
      }}
      className="app-dialog-panel top-[var(--app-safe-top,0px)] bottom-[var(--app-safe-bottom,0px)] m-auto max-h-[calc(100dvh-var(--app-safe-top,0px)-var(--app-safe-bottom,0px)-2rem)] w-[calc(100%-2rem)] max-w-sm grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden overscroll-contain open:grid"
    >
      <header className="flex items-center gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-copper/10 text-copper">
          <ChartNoAxesColumn className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-base leading-tight text-ink sm:text-lg">Weekly hours</h3>
          <p id={dateId} className="mt-0.5 text-sm text-muted">{formatWeekRange(week)}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close week details"
          className="app-dialog-close"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>
      <div className="mx-4 my-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-2xl border border-outline/70 bg-soft/70 px-3 py-2.5 sm:mx-5">
        <span className="text-sm font-medium text-muted">Week total</span>
        <span className="min-w-0 wrap-anywhere text-2xl font-semibold leading-tight tracking-tight text-primary tabular-nums">
          {formatVisitDuration(week.minutes)}
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="px-4 pb-5 pt-1 text-sm text-muted sm:px-5">No field hours recorded for this week.</p>
      ) : (
        <ul
          aria-label="Entries for selected week"
          tabIndex={0}
          className="mx-4 min-h-0 divide-y divide-outline/60 overflow-y-auto overscroll-contain pb-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:mx-5"
        >
          {entries.map(({ key, date, title, minutes, entry }) => {
            const Icon = entry ? Clock3 : ContactRound;
            const rowClass = 'flex min-h-14 w-full items-center gap-2.5 px-1 py-2 text-left';
            const details = (
              <>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-outline/70 bg-soft/60 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block wrap-anywhere text-sm font-semibold text-ink">{title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-muted">
                    {formatDate(date, shortDate)} · {entry ? 'Standalone' : 'Visit'}
                    {entry && <Pencil className="size-3 text-primary" aria-hidden="true" />}
                  </span>
                </span>
                <span className="max-w-[44%] shrink-0 wrap-anywhere text-right text-sm font-semibold text-primary tabular-nums">
                  {formatVisitDuration(minutes)}
                </span>
              </>
            );
            return (
              <li key={key}>
                {entry ? (
                  <button
                    type="button"
                    aria-label={`Edit ${title}, ${formatDate(date, shortDate)}, ${formatVisitDuration(minutes)}`}
                    onClick={() => onEdit(entry)}
                    className={`${rowClass} cursor-pointer rounded-lg transition-colors hover:bg-primary/8 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary`}
                  >
                    {details}
                  </button>
                ) : <div className={rowClass}>{details}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </dialog>
  );
}

export function FieldHoursCard() {
  const { people, visits, standaloneHours } = useApp();
  const [month, setMonth] = useState(() => dateKey().slice(0, 7));
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);
  const [showWeek, setShowWeek] = useState(false);
  const [editor, setEditor] = useState<{ entry?: StandaloneHoursEntry } | null>(null);
  const { total, visitMinutes, standaloneMinutes, missing, weeks } = summarizeHours(visits, month, standaloneHours);
  const maxMinutes = Math.max(...weeks.map(week => week.minutes));
  const selected = weeks.find(week => week.start === selectedWeek);

  const weekEntries: WeekEntry[] = [];
  if (showWeek && !editor && selected?.minutes) {
    const personNames = new Map(people.map(person => [person.id, person.name]));
    for (const visit of visits) {
      const date = visit.visitedAt.split('T')[0];
      if (date >= selected.start && date <= selected.end && isDateKey(date) && isVisitDuration(visit.durationMinutes)) {
        weekEntries.push({
          key: `visit-${visit.id}`,
          date,
          title: personNames.get(visit.personId) ?? 'Contact visit',
          minutes: visit.durationMinutes,
        });
      }
    }
    for (const entry of standaloneHours) {
      if (entry.date >= selected.start && entry.date <= selected.end) {
        weekEntries.push({
          key: `standalone-${entry.id}`,
          date: entry.date,
          title: entry.note || 'Standalone hours',
          minutes: entry.durationMinutes,
          entry,
        });
      }
    }
    weekEntries.sort((a, b) => b.date.localeCompare(a.date));
  }

  function changeMonth(nextMonth: string) {
    setMonth(nextMonth);
    setSelectedWeek(null);
  }

  function showSavedEntry(entry: StandaloneHoursEntry) {
    const entryMonth = entry.date.slice(0, 7);
    const weekStart = dateKey(startOfWeek(fromDateKey(entry.date)));
    setMonth(entryMonth);
    setSelectedWeek(weekStart.startsWith(entryMonth) ? weekStart : `${entryMonth}-01`);
  }

  return (
    <section aria-labelledby="field-hours-title" className="glass-card glass-card--frosted min-w-0 rounded-[26px] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="field-hours-title" className="flex items-center gap-2 text-base font-semibold text-ink sm:text-lg">
          <ChartNoAxesColumn className="size-5 shrink-0 text-copper" aria-hidden="true" /> Field Hours
        </h2>
        <button
          type="button"
          onClick={() => setEditor({})}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-outline bg-surface/70 px-3 text-sm font-semibold text-primary transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Plus className="size-4" aria-hidden="true" /> Add hours
        </button>
      </div>
      <VisitHoursMonthPicker month={month} onChange={changeMonth} label="field hours" />
      <div className="mb-4 mt-3" aria-live="polite">
        <p className="text-sm text-muted">Monthly total</p>
        <p className="mt-0.5 break-words text-[2rem] font-semibold leading-tight tracking-tight text-primary tabular-nums sm:text-4xl">
          {formatVisitDuration(total)}
        </p>
        {total > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            <span>Visits · {formatVisitDuration(visitMinutes)}</span>
            <span>Standalone · {formatVisitDuration(standaloneMinutes)}</span>
          </p>
        )}
      </div>

      {total > 0 ? (
        <>
          <p className="mb-1 text-xs font-medium text-muted">Time by week</p>
          <div className="flex items-end gap-1" role="group" aria-label="Weekly field hours">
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
                  aria-haspopup="dialog"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedWeek(week.start);
                    setShowWeek(true);
                  }}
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
          <p className="mt-2 min-h-5 text-xs text-muted">Select a week to see its entries.</p>
        </>
      ) : <p className="text-sm text-muted">No field hours recorded for this month.</p>}
      {missing > 0 && (
        <p className="mt-2 text-xs text-muted">
          {missing} {missing === 1 ? 'visit has' : 'visits have'} no time recorded.
        </p>
      )}
      {showWeek && selected && !editor && (
        <WeekHoursDialog
          week={selected}
          entries={weekEntries}
          onEdit={(entry) => setEditor({ entry })}
          onDismiss={() => setShowWeek(false)}
        />
      )}
      {editor && (
        <StandaloneHoursDialog
          entry={editor.entry}
          onSave={showSavedEntry}
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  );
}
