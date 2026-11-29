import React from 'react';
import { Person, Territory, Visit } from '../../types';
import { Avatar } from '../common/Avatar';
import { formatDate, isDateKey } from '../../utils/dates';
import { ChevronRight, Calendar, MapPin } from 'lucide-react';

interface RecordCardProps {
  person: Person;
  territory: Territory | null;
  latestVisit: Visit | null;
  onClick: () => void;
}

export const RecordCard: React.FC<RecordCardProps> = ({
  person,
  territory,
  latestVisit,
  onClick,
}) => {
  const visitDay = latestVisit?.visitedAt.split('T')[0];
  const formattedVisitDate = isDateKey(visitDay)
    ? formatDate(visitDay, { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-card glass-card--interactive group flex min-h-16 w-full cursor-pointer items-center justify-between gap-2 rounded-[20px] p-4 text-left"
    >
      <span className="flex min-w-0 flex-1 items-center gap-3.5">
        <span aria-hidden="true"><Avatar photoRef={person.photoRef} name={person.name} size="md" /></span>

        <span className="min-w-0 flex-1">
          <span className="font-heading block truncate text-base text-ink transition-colors group-hover:text-primary">
            {person.name}
          </span>

          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm font-normal text-muted max-[359px]:flex-col max-[359px]:items-start">
            <span className="flex min-w-0 max-w-full items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-muted/70" aria-hidden="true" />
              <span className="truncate">{territory ? territory.name : 'Unassigned'}</span>
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0 text-muted/70" aria-hidden="true" />
              {formattedVisitDate ? <time dateTime={visitDay}>{formattedVisitDate}</time> : (latestVisit ? 'Date unavailable' : 'No visits')}
            </span>
          </span>
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted/60 transition-colors group-hover:text-primary" aria-hidden="true" />
    </button>
  );
};
