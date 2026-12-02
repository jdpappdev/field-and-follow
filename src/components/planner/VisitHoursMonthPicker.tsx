import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate } from '../../utils/dates';
import { shiftVisitMonth } from '../../utils/visitHours';

const monthButton = 'grid size-11 shrink-0 place-items-center rounded-xl text-primary hover:bg-primary/8 focus-visible:outline-2 focus-visible:outline-primary';

export function VisitHoursMonthPicker({
  month,
  onChange,
  label = 'visit hours',
}: {
  month: string;
  onChange: (month: string) => void;
  label?: string;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-1 rounded-2xl border border-outline/70 bg-surface/60" role="group" aria-label={`${label} month`}>
      <button type="button" className={monthButton} aria-label={`Previous ${label} month`} onClick={() => onChange(shiftVisitMonth(month, -1))}>
        <ChevronLeft className="size-[18px]" aria-hidden="true" />
      </button>
      <span className="px-0.5 text-center text-sm font-semibold text-ink" aria-live="polite">
        {formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}
      </span>
      <button type="button" className={monthButton} aria-label={`Next ${label} month`} onClick={() => onChange(shiftVisitMonth(month, 1))}>
        <ChevronRight className="size-[18px]" aria-hidden="true" />
      </button>
    </div>
  );
}
