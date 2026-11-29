import { HardDrive } from 'lucide-react';
import { version } from '../../../package.json';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../common/PageHeader';
import { AppearanceCard } from './AppearanceCard';
import { BackupCard } from './BackupCard';

const projectPageUrl = import.meta.env.VITE_PROJECT_PAGE_URL?.trim();
const projectActionClass = 'inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-95';
const projectCardContent = (
  <>
    <img src="/icon-192.png" alt="" className="size-9 shrink-0 rounded-[10px]" />
    <span className="font-heading text-base text-ink">More about this project</span>
  </>
);

export function SettingsView() {
  const { people, visits, territories, showToast } = useApp();

  return (
    <main className="mx-auto w-full max-w-6xl px-3 pb-28 pt-6 sm:px-6 lg:px-9 lg:pt-10">
      <PageHeader title="Settings" />

      <AppearanceCard />
      <section className="glass-card glass-card--frosted mb-4 max-w-lg rounded-[24px] p-5">
        <div className="flex items-center gap-3">
          <HardDrive className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-base font-bold text-ink">Storage on this device</h2>
        </div>
        <p className="mt-2 text-sm text-muted">Contacts, visits, territories, and photos are saved locally.</p>
        <dl className="mt-4 divide-y divide-outline border-t border-outline text-sm">
          <div className="flex justify-between gap-4 py-2.5"><dt>Contacts</dt><dd className="font-semibold tabular-nums">{people.length}</dd></div>
          <div className="flex justify-between gap-4 py-2.5"><dt>Visits</dt><dd className="font-semibold tabular-nums">{visits.length}</dd></div>
          <div className="flex justify-between gap-4 py-2.5"><dt>Territories</dt><dd className="font-semibold tabular-nums">{territories.length}</dd></div>
        </dl>
      </section>
      <BackupCard />
      <div className="glass-card glass-card--frosted mt-4 flex max-w-lg justify-center rounded-[24px] p-5">
        {projectPageUrl ? (
          <a href={projectPageUrl} className={projectActionClass}>
            {projectCardContent}
          </a>
        ) : (
          <button type="button" className={projectActionClass} onClick={() => showToast('The project page isn’t available yet.')}>
            {projectCardContent}
          </button>
        )}
      </div>
      <footer className="mt-5 max-w-lg text-center text-xs text-muted">
        Field and Follow · v{version}
      </footer>
    </main>
  );
}
