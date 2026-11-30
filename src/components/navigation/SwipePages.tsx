import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ActiveTab } from '../../types';
import { mainTabs } from './AppNavigation';

const dragThreshold = 14;
const edgeInset = 24;
const excludedAreas = 'dialog, [role="dialog"], [role="menu"], form, input, select, textarea, [contenteditable="true"], [data-page-swipe-ignore]';
const typingFields = 'textarea, [contenteditable="true"], input:not([type]), input:is([type="text"], [type="search"], [type="url"], [type="tel"], [type="email"], [type="number"], [type="password"])';

type Preview = {
  from: ActiveTab;
  tab: ActiveTab;
  direction: -1 | 1;
  top: number;
  height: number;
};

type Drag = {
  identifier: number;
  startX: number;
  startY: number;
  startedAt: number;
  width: number;
  offset: number;
  preview: Preview | null;
};

type SwipePagesProps = {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  renderPage: (tab: ActiveTab) => ReactNode;
};

function shift(x: number): string {
  return `translate3d(${x}px, 0, 0)`;
}

export function SwipePages({ activeTab, onSelectTab, renderPage }: SwipePagesProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const dragOffset = useRef(0);
  const [preview, setPreview] = useState<Preview | null>(null);
  const visiblePreview = preview?.from === activeTab ? preview : null;

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (visiblePreview) {
      track.style.transform = shift(dragOffset.current);
      return;
    }
    animation.current?.cancel();
    animation.current = null;
    track.style.removeProperty('transform');
  }, [activeTab, visiblePreview]);

  useEffect(() => {
    const surface = surfaceRef.current;
    const track = trackRef.current;
    if (!surface || !track) return;
    const gestureSurface = surface;
    const gestureTrack = track;

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const tabIndex = mainTabs.findIndex(({ tab }) => tab === activeTab);
    let drag: Drag | null = null;

    function settle(commit: boolean) {
      const current = drag;
      drag = null;
      if (!current?.preview) return;

      const nextTab = current.preview.tab;
      const end = commit ? -current.preview.direction * current.width : 0;
      const finish = () => {
        setPreview(null);
        if (commit) onSelectTab(nextTab);
      };

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(current.offset - end) < 1) {
        finish();
        return;
      }

      const transition = gestureTrack.animate(
        [{ transform: shift(current.offset) }, { transform: shift(end) }],
        { duration: 180, easing: 'cubic-bezier(0.2, 0.75, 0.28, 1)', fill: 'forwards' },
      );
      animation.current = transition;
      transition.onfinish = () => {
        if (animation.current === transition) finish();
      };
    }

    function start(event: TouchEvent) {
      if (animation.current) return;
      if (event.touches.length !== 1) {
        settle(false);
        return;
      }

      const touch = event.touches[0];
      const bounds = gestureSurface.getBoundingClientRect();
      const horizontalEdge = touch.clientX - bounds.left;
      if (
        horizontalEdge < edgeInset || horizontalEdge > bounds.width - edgeInset ||
        (event.target instanceof Element && event.target.closest(excludedAreas)) ||
        document.querySelector('dialog[open], [aria-modal="true"]') ||
        document.activeElement?.matches(typingFields)
      ) return;

      drag = {
        identifier: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startedAt: event.timeStamp,
        width: bounds.width,
        offset: 0,
        preview: null,
      };
      dragOffset.current = 0;
    }

    function move(event: TouchEvent) {
      if (!drag) return;
      if (event.touches.length !== 1) {
        settle(false);
        return;
      }

      const touch = event.touches[0];
      if (touch.identifier !== drag.identifier) return;
      const x = touch.clientX - drag.startX;
      const y = Math.abs(touch.clientY - drag.startY);

      if (!drag.preview) {
        if (y >= dragThreshold && y >= Math.abs(x)) {
          drag = null;
          return;
        }
        if (Math.abs(x) < dragThreshold || Math.abs(x) <= y * 1.3 || !event.cancelable) return;

        const direction = x < 0 ? 1 : -1;
        const next = mainTabs[tabIndex + direction];
        if (!next) {
          event.preventDefault();
          return;
        }

        const bounds = gestureSurface.getBoundingClientRect();
        const scrollBounds = gestureSurface.closest('.android-shell .android-page-scroll')?.getBoundingClientRect();
        const viewportTop = Math.max(bounds.top, scrollBounds?.top ?? 0);
        const viewportBottom = Math.min(scrollBounds?.bottom ?? window.innerHeight, window.innerHeight);
        drag.preview = {
          from: activeTab,
          tab: next.tab,
          direction,
          top: viewportTop - bounds.top,
          height: Math.max(0, viewportBottom - viewportTop),
        };
        setPreview(drag.preview);
      }

      if (event.cancelable) event.preventDefault();
      const direction = drag.preview.direction;
      const distance = Math.min(drag.width, Math.max(0, -x * direction));
      drag.offset = -direction * distance;
      dragOffset.current = drag.offset;
      if (gestureTrack.childElementCount === 2) gestureTrack.style.transform = shift(drag.offset);
    }

    function end(event: TouchEvent) {
      if (!drag || !Array.from(event.changedTouches).some(touch => touch.identifier === drag?.identifier)) return;
      const distance = Math.abs(drag.offset);
      const speed = distance / Math.max(1, event.timeStamp - drag.startedAt);
      settle(distance >= drag.width * 0.28 || (distance >= 40 && speed >= 0.55));
    }

    function cancel() {
      settle(false);
    }

    function reset() {
      drag = null;
      setPreview(null);
    }

    surface.addEventListener('touchstart', start, { ...options, passive: true });
    surface.addEventListener('touchmove', move, { ...options, passive: false });
    surface.addEventListener('touchend', end, { ...options, passive: true });
    surface.addEventListener('touchcancel', cancel, { ...options, passive: true });
    window.addEventListener('resize', reset, options);
    window.addEventListener('blur', reset, options);
    return () => {
      listeners.abort();
      animation.current?.cancel();
    };
  }, [activeTab, onSelectTab]);

  const pages = visiblePreview ? [activeTab, visiblePreview.tab] : [activeTab];
  return (
    <div ref={surfaceRef} className="relative flex min-w-0 flex-1 flex-col overflow-x-clip">
      <div ref={trackRef} data-page-track className="relative flex min-w-0 flex-1 flex-col">
        {pages.map(tab => {
          const incoming = tab === activeTab ? null : visiblePreview;
          return (
            <div
              key={tab}
              data-page-pane={tab}
              inert={incoming !== null}
              aria-hidden={incoming ? true : undefined}
              className={incoming
                ? `pointer-events-none absolute flex w-full flex-col overflow-clip ${incoming.direction === 1 ? 'left-full' : 'right-full'}`
                : 'flex min-w-0 flex-1 flex-col'}
              style={incoming ? { top: incoming.top, height: incoming.height } : undefined}
            >
              {renderPage(tab)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
