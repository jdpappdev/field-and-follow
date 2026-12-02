import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import type { StandaloneHoursEntry } from '../../types';
import { dateKey, isDateKey } from '../../utils/dates';
import { isVisitDuration } from '../../utils/visitHours';

const fieldClass = 'mt-1 min-h-11 w-full min-w-0 rounded-xl border border-outline bg-surface px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-primary';
const buttonClass = 'min-h-11 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50';

export function StandaloneHoursDialog({
  entry,
  onSave,
  onClose,
}: {
  entry?: StandaloneHoursEntry;
  onSave: (entry: StandaloneHoursEntry) => void;
  onClose: () => void;
}) {
  const { saveStandaloneHours, deleteStandaloneHours } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const noteId = useId();
  const [date, setDate] = useState(() => entry?.date ?? dateKey());
  const [hours, setHours] = useState(() => entry ? String(Math.floor(entry.durationMinutes / 60)) : '');
  const [minutes, setMinutes] = useState(() => entry ? String(entry.durationMinutes % 60) : '');
  const [note, setNote] = useState(entry?.note ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  useLayoutEffect(() => {
    if (confirmDelete) keepButton.current?.focus();
  }, [confirmDelete]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!isDateKey(date)) {
      setError('Enter a valid date.');
      return;
    }
    const wholeHours = Number(hours);
    const extraMinutes = Number(minutes);
    const durationMinutes = wholeHours * 60 + extraMinutes;
    if (!Number.isSafeInteger(wholeHours) || wholeHours < 0 || !Number.isInteger(extraMinutes) || extraMinutes < 0 || extraMinutes > 59) {
      setError('Enter whole hours and minutes from 0 to 59.');
      return;
    }
    if (!isVisitDuration(durationMinutes)) {
      setError('Enter a duration greater than zero.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const saved = await saveStandaloneHours({ id: entry?.id, date, durationMinutes, note });
      onSave(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save these hours. Try again.');
      setBusy(false);
    }
  }

  async function remove() {
    if (!entry || busy) return;
    setBusy(true);
    setError('');
    try {
      await deleteStandaloneHours(entry.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this entry. Try again.');
      setBusy(false);
    }
  }

  function keepEntry() {
    setConfirmDelete(false);
    setError('');
    title.current?.focus();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (busy) return;
        if (confirmDelete) keepEntry();
        else onClose();
      }}
      className="app-dialog-panel top-[var(--app-safe-top,0px)] bottom-[var(--app-safe-bottom,0px)] m-auto max-h-[calc(100dvh-var(--app-safe-top,0px)-var(--app-safe-bottom,0px)-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain p-5"
    >
      <h3 id={titleId} ref={title} tabIndex={-1} className="text-lg font-bold text-ink">
        {confirmDelete ? 'Delete these hours?' : entry ? 'Edit standalone hours' : 'Log standalone hours'}
      </h3>
      {confirmDelete && (
        <div className="mt-2">
          <p className="text-sm text-muted">This entry will be removed from your Field Hours totals.</p>
          {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button ref={keepButton} type="button" disabled={busy} onClick={keepEntry} className={`${buttonClass} border border-outline text-ink hover:bg-soft`}>Keep entry</button>
            <button type="button" disabled={busy} onClick={remove} className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}>Delete entry</button>
          </div>
        </div>
      )}
      <form onSubmit={save} onChange={() => { if (error) setError(''); }} noValidate hidden={confirmDelete} className="mt-4">
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <label className="block min-w-0 text-sm font-medium text-ink">
            Date
            <input type="date" value={date} onChange={event => setDate(event.target.value)} className={fieldClass} required />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Hours
              <input type="number" inputMode="numeric" min="0" step="1" placeholder="0" value={hours} onChange={event => setHours(event.target.value)} className={fieldClass} />
            </label>
            <label className="block text-sm font-medium text-ink">
              Minutes
              <input type="number" inputMode="numeric" min="0" max="59" step="1" placeholder="0" value={minutes} onChange={event => setMinutes(event.target.value)} className={fieldClass} />
            </label>
          </div>
          <div>
            <label htmlFor={noteId} className="block text-sm font-medium text-ink">
              Note <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea id={noteId} rows={2} value={note} onChange={event => setNote(event.target.value)} className={`${fieldClass} block resize-y`} />
          </div>
        </fieldset>
        {!confirmDelete && error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-outline pt-3">
          {entry && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setConfirmDelete(true);
              }}
              disabled={busy}
              className={`${buttonClass} mr-auto px-2 text-red-700 hover:bg-red-50`}
            >
              Delete
            </button>
          )}
          <button type="button" disabled={busy} onClick={onClose} className={`${buttonClass} border border-outline text-ink hover:bg-soft`}>Cancel</button>
          <button type="submit" disabled={busy} className={`${buttonClass} bg-copper text-white hover:bg-copper-hover`}>
            {entry ? 'Save changes' : 'Save hours'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
