import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import type { ActiveTab } from '../../types';
import { mainTabs } from './AppNavigation';

const dragThreshold = 8;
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
  from: ActiveTab;
  startX: number;
  startY: number;
  lastX: number;
  lastAt: number;
  velocity: number;
  width: number;
  offset: number;
  preview: Preview | null;
};

type Transition = {
  animation: Animation;
  destination: ActiveTab | null;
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
  const transition = useRef<Transition | null>(null);
  const currentTab = useRef(activeTab);
  const dragOffset = useRef(0);
  const [preview, setPreview] = useState<Preview | null>(null);
  const visiblePreview = preview?.from === activeTab ? preview : null;

  useLayoutEffect(() => {
    currentTab.current = activeTab;
    const track = trackRef.current;
    if (!track) return;
    if (visiblePreview) {
      track.style.transform = shift(dragOffset.current);
      return;
    }
    transition.current?.animation.cancel();
    transition.current = null;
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
    let drag: Drag | null = null;
    let frame = 0;

    function cancelFrame() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    function finish(destination: ActiveTab | null) {
      setPreview(null);
      if (destination) onSelectTab(destination);
    }

    function settle(commit: boolean) {
      const current = drag;
      drag = null;
      cancelFrame();
      if (!current?.preview || current.from !== currentTab.current) return;

      const destination = commit ? current.preview.tab : null;
      const end = commit ? -current.preview.direction * current.width : 0;
      const remaining = Math.abs(current.offset - end);

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || remaining < 1) {
        finish(destination);
        return;
      }

      const animation = gestureTrack.animate(
        [{ transform: shift(current.offset) }, { transform: shift(end) }],
        { duration: 100 + 55 * remaining / current.width, easing: 'cubic-bezier(0.2, 0.75, 0.28, 1)', fill: 'forwards' },
      );
      transition.current = { animation, destination };
      animation.onfinish = () => {
        if (transition.current?.animation === animation) finish(destination);
      };
    }

    function start(event: PointerEvent) {
      if (event.pointerType !== 'touch') return;
      if (!event.isPrimary) {
        settle(false);
        return;
      }

      const bounds = gestureSurface.getBoundingClientRect();
      const horizontalEdge = event.clientX - bounds.left;
      const focused = document.activeElement;
      if (
        horizontalEdge < edgeInset || horizontalEdge > bounds.width - edgeInset ||
        (event.target instanceof Element && event.target.closest(excludedAreas)) ||
        document.querySelector('dialog[open], [aria-modal="true"]') ||
        (focused?.matches(typingFields) && focused.closest('form'))
      ) return;

      const pending = transition.current;
      if (pending) {
        // Keep the new pointer on the stable surface while the previous page unmounts.
        gestureSurface.setPointerCapture(event.pointerId);
        flushSync(() => finish(pending.destination));
      }

      drag = {
        identifier: event.pointerId,
        from: currentTab.current,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastAt: event.timeStamp,
        velocity: 0,
        width: bounds.width,
        offset: 0,
        preview: null,
      };
      dragOffset.current = 0;
    }

    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.identifier || drag.from !== currentTab.current) return;

      const x = event.clientX - drag.startX;
      const y = Math.abs(event.clientY - drag.startY);
      const elapsed = Math.max(1, event.timeStamp - drag.lastAt);
      drag.velocity = (event.clientX - drag.lastX) / elapsed;
      drag.lastX = event.clientX;
      drag.lastAt = event.timeStamp;

      if (!drag.preview) {
        if (y >= dragThreshold && y >= Math.abs(x)) {
          drag = null;
          return;
        }
        if (Math.abs(x) < dragThreshold || Math.abs(x) <= y * 1.2) return;

        const direction = x < 0 ? 1 : -1;
        const from = drag.from;
        const tabIndex = mainTabs.findIndex(({ tab }) => tab === from);
        const next = mainTabs[tabIndex + direction];
        if (!next) return;

        gestureSurface.setPointerCapture(event.pointerId);
        const bounds = gestureSurface.getBoundingClientRect();
        const scrollBounds = gestureSurface.closest('.android-shell .android-page-scroll')?.getBoundingClientRect();
        const viewportTop = Math.max(bounds.top, scrollBounds?.top ?? 0);
        const viewportBottom = Math.min(scrollBounds?.bottom ?? window.innerHeight, window.innerHeight);
        drag.preview = {
          from,
          tab: next.tab,
          direction,
          top: viewportTop - bounds.top,
          height: Math.max(0, viewportBottom - viewportTop),
        };
        setPreview(drag.preview);
      }

      const direction = drag.preview.direction;
      const distance = Math.min(drag.width, Math.max(0, -x * direction));
      drag.offset = -direction * distance;
      dragOffset.current = drag.offset;
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (gestureTrack.childElementCount === 2) gestureTrack.style.transform = shift(dragOffset.current);
        });
      }
    }

    function end(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.identifier) return;
      const distance = Math.abs(drag.offset);
      const flick = drag.preview && distance >= 32 && event.timeStamp - drag.lastAt < 90
        && -drag.preview.direction * drag.velocity >= 0.45;
      settle(distance >= Math.min(110, drag.width * 0.24) || Boolean(flick));
    }

    function cancel(event: PointerEvent) {
      if (event.pointerId === drag?.identifier) settle(false);
    }

    function lostCapture(event: PointerEvent) {
      if (event.target === gestureSurface) cancel(event);
    }

    function reset() {
      drag = null;
      cancelFrame();
      setPreview(null);
    }

    surface.addEventListener('pointerdown', start, options);
    surface.addEventListener('pointermove', move, options);
    surface.addEventListener('pointerup', end, options);
    surface.addEventListener('pointercancel', cancel, options);
    surface.addEventListener('lostpointercapture', lostCapture, options);
    window.addEventListener('resize', reset, options);
    window.addEventListener('blur', reset, options);
    return () => {
      listeners.abort();
      cancelFrame();
      transition.current?.animation.cancel();
    };
  }, [onSelectTab]);

  const pages = visiblePreview ? [activeTab, visiblePreview.tab] : [activeTab];
  return (
    <div ref={surfaceRef} data-page-swipe-surface className="relative flex min-w-0 flex-1 flex-col overflow-x-clip">
      <div ref={trackRef} data-page-track data-swiping={visiblePreview ? '' : undefined} className="relative flex min-w-0 flex-1 flex-col">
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
