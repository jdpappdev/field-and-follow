import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { formatDate } from '../../utils/dates';

const defaultGreeting = 'Welcome!';
const greetingLimit = 40;
const storageKey = 'ministry-app:greeting';
const buttonClass = 'inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-outline bg-surface px-3 text-sm font-semibold text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function HomeGreeting({ today }: { today: string }) {
  const [greeting, setGreeting] = useState(() => {
    try {
      const saved = window.localStorage.getItem(storageKey)?.trim();
      return saved && saved.length <= greetingLimit ? saved : defaultGreeting;
    } catch {
      return defaultGreeting;
    }
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<'length' | 'storage' | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const editing = draft !== null;

  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);

  function closeEditor() {
    setDraft(null);
    setError(null);
    editButton.current?.focus();
  }

  function saveGreeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextGreeting = draft?.trim() ?? '';
    if (nextGreeting.length === 0 || nextGreeting.length > greetingLimit) {
      setError('length');
      input.current?.focus();
      return;
    }

    try {
      window.localStorage.setItem(storageKey, nextGreeting);
    } catch {
      setError('storage');
      return;
    }
    setGreeting(nextGreeting);
    closeEditor();
  }

  return (
    <>
      <header className="mb-5 flex items-start justify-between gap-2 sm:mb-7">
        <div className="min-w-0">
          <h1 className="planner-heading text-balance wrap-anywhere text-[clamp(2rem,10vw,2.65rem)] leading-[1.04] text-ink sm:text-6xl">{greeting}</h1>
          <p className="mt-1 text-sm font-medium text-muted">
            <time dateTime={today}>{formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</time>
          </p>
        </div>
        <button
          ref={editButton}
          type="button"
          aria-label="Edit greeting"
          aria-expanded={editing}
          title="Edit greeting"
          onClick={() => {
            if (editing) closeEditor();
            else setDraft(greeting);
          }}
          className={buttonClass}
        >
          <Pencil className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Edit greeting</span>
        </button>
      </header>

      {draft !== null && (
        <form
          className="glass-card glass-card--frosted mb-5 max-w-lg rounded-[20px] p-4 sm:mb-7"
          noValidate
          onSubmit={saveGreeting}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing) closeEditor();
          }}
        >
          <label htmlFor="home-greeting" className="text-sm font-semibold text-ink">Greeting</label>
          <input
            ref={input}
            id="home-greeting"
            type="text"
            required
            maxLength={greetingLimit}
            enterKeyHint="done"
            value={draft}
            aria-invalid={error === 'length' || undefined}
            aria-describedby={error === 'length' ? 'greeting-limit greeting-error' : 'greeting-limit'}
            onChange={(event) => {
              setDraft(event.target.value);
              setError(null);
            }}
            className="mt-1 block min-h-11 w-full rounded-xl border border-outline bg-surface px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-primary"
          />
          <div className="mt-2 flex justify-between gap-2 text-sm text-muted">
            <p id="greeting-limit">Up to {greetingLimit} characters</p>
            <span aria-hidden="true" className="tabular-nums">{draft.length}/{greetingLimit}</span>
          </div>
          {error && (
            <p id="greeting-error" role="alert" className="mt-2 text-sm font-medium text-red-700">
              {error === 'length'
                ? `Enter a greeting from 1 to ${greetingLimit} characters.`
                : 'This browser could not save your greeting. Check your local storage settings and try again.'}
            </p>
          )}
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="button" className={buttonClass} onClick={closeEditor}>Cancel</button>
            <button type="submit" className="min-h-11 cursor-pointer rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Save greeting
            </button>
          </div>
        </form>
      )}
    </>
  );
}
