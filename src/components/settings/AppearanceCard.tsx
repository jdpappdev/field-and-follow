import { useState } from 'react';
import { Palette } from 'lucide-react';
import { accents, getAccent, setAccent, type Accent } from '../../services/accent';

export function AppearanceCard() {
  const [accent, setSelectedAccent] = useState(getAccent);

  function selectAccent(choice: Accent) {
    setAccent(choice);
    setSelectedAccent(choice);
  }

  return (
    <section className="glass-card glass-card--frosted mb-4 max-w-lg rounded-[24px] p-5" aria-labelledby="appearance-title">
      <div className="flex items-center gap-3">
        <Palette className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <h2 id="appearance-title" className="text-base text-ink">Appearance</h2>
      </div>

      <fieldset className="mt-3 grid grid-cols-4 gap-1">
        <legend className="sr-only">Accent color</legend>
        {accents.map(({ id, label }) => (
          <label key={id} data-accent={id} className="accent-option">
            <input
              className="sr-only"
              type="radio"
              name="accent-color"
              value={id}
              checked={accent === id}
              onChange={() => selectAccent(id)}
            />
            <span className="accent-option-swatch" aria-hidden="true" />
            {label}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
