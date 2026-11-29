import { CalendarDays, ContactRound, House, MapPin, Settings } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ActiveTab } from '../../types';

const tabs = [
  { tab: 'home', label: 'Home', icon: House },
  { tab: 'records', label: 'Contacts', icon: ContactRound },
  { tab: 'calendar', label: 'Calendar', icon: CalendarDays },
  { tab: 'territories', label: 'Territories', icon: MapPin },
  { tab: 'settings', label: 'Settings', icon: Settings },
] as const;

export function AppNavigation({ layout }: { layout: 'mobile' | 'tablet' | 'desktop' }) {
  const { activeTab, setActiveTab, setSelectedPersonId } = useApp();
  const mobile = layout === 'mobile';
  const activeIndex = tabs.findIndex(({ tab }) => tab === activeTab);

  function selectTab(tab: ActiveTab) {
    if (tab === 'records') setSelectedPersonId(null);
    setActiveTab(tab);
  }

  const navClass = {
    mobile: 'mobile-nav fixed left-[max(0.75rem,var(--app-safe-left,0px))] right-[max(0.75rem,var(--app-safe-right,0px))] bottom-[max(0.65rem,var(--app-safe-bottom,env(safe-area-inset-bottom,0px)))] z-40 mx-auto isolate grid max-w-[460px] grid-cols-5 rounded-[23px] p-1.5 md:hidden',
    tablet: 'grid grid-cols-5 gap-1 rounded-xl border border-outline bg-soft p-1',
    desktop: 'grid gap-1',
  }[layout];
  const buttonClass = {
    mobile: 'mobile-nav__button relative flex-col gap-1 rounded-[17px] px-0.5 py-1.5 text-[10px]',
    tablet: 'gap-1.5 rounded-lg px-2 text-xs',
    desktop: 'justify-start gap-3 rounded-xl px-3.5 text-sm',
  }[layout];

  return (
    <nav aria-label="Main navigation" className={navClass}>
      {mobile && (
        <span className="mobile-nav__track" aria-hidden="true">
          <span className="mobile-nav__indicator" style={{ transform: `translateX(${activeIndex * 100}%)` }}>
            <span className="mobile-nav__lens" />
          </span>
        </span>
      )}
      {tabs.map(({ tab, icon: Icon, label }) => (
        <button
          key={tab}
          type="button"
          aria-current={activeTab === tab ? 'page' : undefined}
          onClick={() => selectTab(tab)}
          className={`flex min-h-11 min-w-0 items-center justify-center font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${buttonClass} ${mobile ? '' : activeTab === tab ? 'bg-primary text-white' : 'text-muted hover:bg-soft-strong hover:text-ink'}`}
        >
          <Icon className="mobile-nav__icon size-[18px] shrink-0" aria-hidden="true" />
          {label}
        </button>
      ))}
    </nav>
  );
}
