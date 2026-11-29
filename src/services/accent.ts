export const accents = [
  { id: 'indigo', label: 'Indigo' },
  { id: 'forest', label: 'Forest' },
  { id: 'rose', label: 'Rose' },
  { id: 'marigold', label: 'Marigold' },
] as const;

export type Accent = (typeof accents)[number]['id'];

const storageKey = 'field-and-follow:accent';
const defaultAccent: Accent = 'indigo';

function parseAccent(value: string | null | undefined): Accent {
  return accents.find(({ id }) => id === value)?.id ?? defaultAccent;
}

function applyAccent(accent: Accent): void {
  const root = document.documentElement;
  if (accent === defaultAccent) {
    delete root.dataset.accent;
  } else {
    root.dataset.accent = accent;
  }
}

export function initializeAccent(): void {
  try {
    applyAccent(parseAccent(window.localStorage.getItem(storageKey)));
  } catch {
    applyAccent(defaultAccent);
  }
}

export function getAccent(): Accent {
  return parseAccent(document.documentElement.dataset.accent);
}

export function setAccent(accent: Accent): void {
  applyAccent(accent);
  try {
    window.localStorage.setItem(storageKey, accent);
  } catch {
    // The selected accent still applies while this page is open.
  }
}
