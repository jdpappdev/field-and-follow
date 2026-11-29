import { useId, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowUpRight, X } from 'lucide-react';

const projectPageUrl = import.meta.env.VITE_PROJECT_PAGE_URL?.trim();
const contactUrl = 'https://jdpappdev.github.io/contact/';

export function AboutProjectCard() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <div className="glass-card glass-card--frosted mt-4 flex max-w-lg justify-center rounded-[24px] p-5">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-95"
        >
          <img src="/icon-192.png" alt="" className="size-9 shrink-0 rounded-[10px]" />
          <span className="font-heading text-base text-ink">More about this project</span>
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="top-[var(--app-safe-top,0px)] bottom-[var(--app-safe-bottom,0px)] m-auto max-h-[calc(100dvh-var(--app-safe-top,0px)-var(--app-safe-bottom,0px)-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain rounded-[20px] border border-outline bg-surface p-5 shadow-e2 backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-ink/40"
      >
        <header className="flex items-center gap-3">
          <img src="/icon-192.png" alt="" className="size-10 shrink-0 rounded-[12px]" />
          <h1 id={titleId} className="min-w-0 flex-1 text-lg leading-snug text-ink">Field and Follow</h1>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close"
              className="grid size-11 cursor-pointer place-items-center rounded-xl border border-outline text-primary hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </form>
        </header>

        <section className="mt-4">
          <h2 className="text-sm text-ink">About the app</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Field and Follow gives you a simple place to keep track of contacts, visits, follow-ups, and territories.
            Your records stay on your device, and you can back them up or restore them anytime in Settings.
          </p>
          {projectPageUrl && (
            <a
              href={projectPageUrl}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Project website <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          )}
        </section>

        <section className="mt-4 border-t border-outline pt-4">
          <h2 className="text-sm text-ink">About the developer</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Hi, I’m Jade Polo, the creator of Field and Follow. I make practical digital tools, and I hope this one
            makes it a little easier to stay in touch with the people you visit.
          </p>
        </section>

        <footer className="mt-4 border-t border-outline pt-4">
          <p className="text-sm font-semibold text-ink">Have a suggestion or an idea in mind?</p>
          <a
            href={contactUrl}
            target={Capacitor.isNativePlatform() ? undefined : '_blank'}
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Contact me
          </a>
        </footer>
      </dialog>
    </>
  );
}
