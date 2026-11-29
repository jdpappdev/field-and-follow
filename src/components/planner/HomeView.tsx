import { ChevronRight, Clock3, ContactRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { addDays, dateKey, formatDate, fromDateKey, fullDate, startOfWeek } from '../../utils/dates';
import { Avatar } from '../common/Avatar';
import { HomeGreeting } from './HomeGreeting';
import { usePlanner } from './usePlanner';
import { VisitHoursCard } from './VisitHoursCard';

type HomeViewProps = {
  onOpenCalendar: (day: string) => void;
  onOpenContact: (id: string) => void;
};

export function HomeView({ onOpenCalendar, onOpenContact }: HomeViewProps) {
  const { people, visits, setActiveTab, setSelectedPersonId } = useApp();
  const { followUps, recentVisits } = usePlanner();
  const today = dateKey();
  const monday = startOfWeek(fromDateKey(today));
  const week = Array.from({ length: 7 }, (_, index) => dateKey(addDays(monday, index)));
  const scheduledDays = new Set(followUps.map(({ day }) => day));
  const next = followUps.find(({ day }) => day >= today);
  const thisWeek = followUps.filter(({ day }) => day >= week[0] && day <= week[6]).length;

  function openContacts() {
    setSelectedPersonId(null);
    setActiveTab('records');
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-9 lg:pt-10">
      <HomeGreeting today={today} />

      <div className="grid gap-5 lg:grid-cols-[1.18fr_1fr] lg:items-start">
        <section className="glass-card glass-card--indigo relative isolate min-w-0 overflow-hidden rounded-[28px] p-4 text-white sm:p-6 lg:row-span-2" aria-labelledby="this-week">
          <h2 id="this-week" className="text-base font-semibold">This week</h2>
          <p className="mt-0.5 text-sm text-white/80">{thisWeek} {thisWeek === 1 ? 'follow-up' : 'follow-ups'}</p>

          <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
            {week.map(day => (
              <button
                key={day}
                type="button"
                onClick={() => onOpenCalendar(day)}
                aria-label={`${formatDate(day, fullDate)}${scheduledDays.has(day) ? ', follow-ups scheduled' : ''}`}
                aria-current={day === today ? 'date' : undefined}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border px-0.5 pb-1.5 pt-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${day === today ? 'glass-chip glass-chip--pearl text-primary' : 'glass-chip text-white hover:bg-white/15'}`}
              >
                <span className="text-[10px] font-medium sm:text-xs">{formatDate(day, { weekday: 'short' })}</span>
                <span className="text-base font-semibold tabular-nums sm:text-lg">{fromDateKey(day).getDate()}</span>
                <span className={`size-1.5 rounded-full ${scheduledDays.has(day) ? day === today ? 'bg-copper' : 'bg-copper-marker' : 'bg-transparent'}`} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="glass-inset mt-4 min-w-0 rounded-[20px] p-3 sm:p-4">
            <p className="mb-1 text-xs font-semibold text-copper-on-dark">Next follow-up</p>
            {next ? (
              <button
                type="button"
                onClick={() => onOpenCalendar(next.day)}
                className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg text-left hover:text-copper-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">{next.person.name}</span>
                  <time className="block text-sm text-white/80" dateTime={next.day}>
                    {formatDate(next.day, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </time>
                </span>
                <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <p className="text-sm text-white/85">Set a follow-up date when you save a visit.</p>
            )}
          </div>
        </section>

        <VisitHoursCard visits={visits} />

        <section className="glass-card glass-card--frosted min-w-0 rounded-[26px]" aria-labelledby="recent-visits">
          <div className="flex items-center justify-between gap-2 border-b border-outline px-4 py-3 sm:px-5">
            <h2 id="recent-visits" className="flex items-center gap-2 text-base font-semibold text-ink sm:text-lg">
              <Clock3 className="size-[18px] shrink-0 text-copper" aria-hidden="true" /> Recent visits
            </h2>
            <button type="button" onClick={openContacts} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1.5 text-xs font-semibold text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-primary sm:text-sm">
              <ContactRound className="size-4" aria-hidden="true" /> Contacts
            </button>
          </div>
          {recentVisits.length ? (
            <ul className="divide-y divide-outline px-3 sm:px-4">
              {recentVisits.map(({ visit, person }) => (
                <li key={visit.id}>
                  <button
                    type="button"
                    onClick={() => onOpenContact(person.id)}
                    className="flex w-full items-center gap-3 rounded-xl px-1.5 py-3 text-left hover:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  >
                    <span aria-hidden="true"><Avatar photoRef={person.photoRef} name={person.name} size="sm" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{person.name}</span>
                      {visit.remarks && <span className="block truncate text-sm text-muted">{visit.remarks}</span>}
                    </span>
                    <time dateTime={visit.visitedAt.split('T')[0]} className="shrink-0 text-xs text-muted">
                      {formatDate(visit.visitedAt.split('T')[0], { month: 'short', day: 'numeric' })}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-5 text-sm text-muted sm:px-5">
              {people.length ? 'Open a contact to record your first visit.' : 'Add a contact to start recording visits.'}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
