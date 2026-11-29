import React, { useState, useEffect } from 'react';
import { Visit, VisitInput } from '../../types';
import { PrimaryButton } from '../common/PrimaryButton';
import { dateKey, isDateKey } from '../../utils/dates';
import { isVisitDuration } from '../../utils/visitHours';
import { X, Calendar, CalendarClock, Clock3, FileText } from 'lucide-react';

interface VisitFormModalProps {
  isOpen: boolean;
  personId: string;
  initialVisit?: Visit | null;
  onSave: (visitData: VisitInput) => Promise<void>;
  onClose: () => void;
}

export const VisitFormModal: React.FC<VisitFormModalProps> = ({
  isOpen,
  personId,
  initialVisit,
  onSave,
  onClose,
}) => {
  const savedDuration = isVisitDuration(initialVisit?.durationMinutes) ? initialVisit.durationMinutes : undefined;
  const allowUnrecordedTime = Boolean(initialVisit) && savedDuration === undefined;
  const [visitedDate, setVisitedDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setVisitedDate(initialVisit?.visitedAt.split('T')[0] || dateKey());
      setRemarks(initialVisit?.remarks ?? '');
      setError(null);
      setIsSaving(false);
    }
  }, [isOpen, initialVisit]);

  if (!isOpen) return null;

  const handleClose = () => {
    setRemarks('');
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const visitDay = fields.get('visitedDate');
    const followUpDay = fields.get('followUpDate');
    if (!isDateKey(visitDay)) {
      setError('Visit date is required.');
      return;
    }

    if (followUpDay && (!isDateKey(followUpDay) || followUpDay < visitDay)) {
      setError('Choose a follow-up date on or after the visit date.');
      return;
    }

    const hours = fields.get('visitHours');
    const minutes = fields.get('visitMinutes');
    const totalMinutes = Number(hours) * 60 + Number(minutes);
    const durationMinutes = allowUnrecordedTime && hours === '' && minutes === '' ? undefined : totalMinutes;
    if (durationMinutes !== undefined && !isVisitDuration(durationMinutes)) {
      setError('Enter how long the visit lasted. It must be at least 1 minute.');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await onSave({
        id: initialVisit?.id,
        personId,
        visitedAt: new Date(visitDay).toISOString(),
        durationMinutes,
        remarks: remarks.trim(),
        nextFollowUpDate: typeof followUpDay === 'string' ? followUpDay || null : null,
      });
      // Clear form state
      setRemarks('');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save visit record.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="visit-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="w-full max-w-md bg-surface rounded-[16px] border border-outline shadow-e3 max-h-[calc(100dvh-2rem)] overflow-y-auto p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-outline">
          <h2 id="visit-form-title" className="text-base font-bold text-ink">
            {initialVisit ? 'Edit Visit' : 'Add New Visit'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] min-w-[44px] p-2 text-muted hover:text-ink rounded-[12px] flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div role="alert" className="p-3 text-sm text-red-600 bg-surface rounded-[14px] border border-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="visit-date" className="block text-sm font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-primary" />
              Visit Date
            </label>
            <input
              id="visit-date"
              name="visitedDate"
              type="date"
              required
              value={visitedDate}
              onChange={(e) => setVisitedDate(e.target.value)}
              className="w-full h-12 px-3.5 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <fieldset className="rounded-[14px] border border-outline bg-soft/60 px-3.5 pb-3 pt-1">
            <legend className="px-1 text-sm font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4 text-copper" aria-hidden="true" />
                Time spent
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-medium text-muted">
                Hours
                <input
                  name="visitHours"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="0"
                  defaultValue={savedDuration === undefined ? '' : Math.floor(savedDuration / 60)}
                  className="mt-1 h-11 w-full rounded-xl border border-outline bg-surface px-3 text-base text-ink focus:outline-2 focus:outline-primary"
                />
              </label>
              <label className="min-w-0 text-xs font-medium text-muted">
                Minutes
                <input
                  name="visitMinutes"
                  type="number"
                  min={0}
                  max={59}
                  step={1}
                  inputMode="numeric"
                  placeholder="0"
                  defaultValue={savedDuration === undefined ? '' : savedDuration % 60}
                  className="mt-1 h-11 w-full rounded-xl border border-outline bg-surface px-3 text-base text-ink focus:outline-2 focus:outline-primary"
                />
              </label>
            </div>
            {allowUnrecordedTime && <p className="mt-2 text-xs text-muted">This visit has no time recorded yet.</p>}
          </fieldset>

          <div>
            <label htmlFor="visit-follow-up" className="block text-sm font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-copper" aria-hidden="true" />
              Follow-up date <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="visit-follow-up"
              name="followUpDate"
              type="date"
              min={visitedDate || undefined}
              defaultValue={initialVisit?.nextFollowUpDate ?? ''}
              className="w-full h-12 px-3.5 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="visit-remarks" className="block text-sm font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-primary" />
              Remarks & Notes
            </label>
            <textarea
              id="visit-remarks"
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter details, conversation topics, return visit notes..."
              className="w-full p-3.5 text-base text-ink bg-surface border border-outline rounded-[14px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving}
              className="h-[52px] min-h-[52px] px-5 text-base font-medium text-ink bg-surface border border-outline hover:bg-soft rounded-[14px] transition-colors"
            >
              Cancel
            </button>
            <PrimaryButton
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : initialVisit ? 'Update Visit' : 'Save Visit'}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
};
