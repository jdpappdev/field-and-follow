import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AppNavigation } from './components/navigation/AppNavigation';
import { SwipePages } from './components/navigation/SwipePages';
import { RecordList } from './components/records/RecordList';
import { RecordDetail } from './components/records/RecordDetail';
import { TerritoriesView } from './components/territories/TerritoriesView';
import { SettingsView } from './components/settings/SettingsView';
import { ToastContainer } from './components/common/ToastContainer';
import { HomeView } from './components/planner/HomeView';
import { CalendarView } from './components/planner/CalendarView';
import { dateKey } from './utils/dates';
import type { ActiveTab } from './types';

function Brand() {
  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <img src="/icon-192.png" alt="" className="size-8 rounded-[10px]" />
      <span className="font-heading text-sm font-bold tracking-tight text-ink">Field and Follow</span>
    </div>
  );
}

function MainAppContent() {
  const { activeTab, setActiveTab, selectedPersonId, setSelectedPersonId, people, isLoading } = useApp();
  const [calendarDate, setCalendarDate] = useState(dateKey);
  const pageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (Capacitor.getPlatform() === 'android') {
      pageRef.current?.scrollTo(0, 0);
    } else {
      window.scrollTo(0, 0);
    }
  }, [activeTab, selectedPersonId]);

  const selectTab = useCallback((tab: ActiveTab) => {
    if (tab === 'records') setSelectedPersonId(null);
    setActiveTab(tab);
  }, [setActiveTab, setSelectedPersonId]);

  function openCalendar(day: string) {
    setCalendarDate(day);
    setActiveTab('calendar');
  }

  function openContact(id: string) {
    setSelectedPersonId(id);
    setActiveTab('records');
  }

  if (isLoading) {
    return (
      <div className="android-page-scroll grid min-h-screen place-content-center justify-items-center gap-3 bg-canvas p-4" role="status">
        <Loader2 className="size-8 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <p className="text-sm text-muted">Loading local records…</p>
      </div>
    );
  }

  const person = people.find(({ id }) => id === selectedPersonId);

  function renderPage(tab: ActiveTab) {
    switch (tab) {
      case 'home':
        return <HomeView onOpenCalendar={openCalendar} onOpenContact={openContact} />;
      case 'records':
        return activeTab === 'records' && person
          ? <RecordDetail key={person.id} person={person} onBack={() => setSelectedPersonId(null)} />
          : <RecordList />;
      case 'calendar':
        return <CalendarView selectedDate={calendarDate} onSelectDate={setCalendarDate} onOpenContact={openContact} />;
      case 'territories':
        return <TerritoriesView />;
      case 'settings':
        return <SettingsView />;
    }
  }

  return (
    <div ref={pageRef} className="android-page-scroll flex min-h-screen flex-col bg-canvas-gradient">
      <ToastContainer />

      <aside className="fixed top-[var(--app-safe-top,0px)] bottom-[var(--app-safe-bottom,0px)] left-[var(--app-safe-left,0px)] z-40 hidden w-64 flex-col gap-6 border-r border-outline bg-surface p-5 lg:flex xl:w-72">
        <div className="border-b border-outline pb-5"><Brand /></div>
        <AppNavigation layout="desktop" activeTab={activeTab} onSelectTab={selectTab} />
      </aside>

      <header className="sticky top-0 z-40 hidden min-h-[58px] items-center justify-between gap-4 border-b border-outline bg-surface px-5 md:flex lg:hidden">
        <Brand />
        <AppNavigation layout="tablet" activeTab={activeTab} onSelectTab={selectTab} />
      </header>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 xl:pl-72">
        <SwipePages activeTab={activeTab} onSelectTab={selectTab} renderPage={renderPage} />
      </div>

      <AppNavigation layout="mobile" activeTab={activeTab} onSelectTab={selectTab} />
    </div>
  );
}

export default function App() {
  return <AppProvider><MainAppContent /></AppProvider>;
}
