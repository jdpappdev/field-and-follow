import type { ReactNode } from 'react';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3 px-1 sm:mb-7 sm:px-0">
      <h1 className="planner-heading text-[2.65rem] leading-[1.04] text-ink sm:text-6xl">{title}</h1>
      {children}
    </header>
  );
}
