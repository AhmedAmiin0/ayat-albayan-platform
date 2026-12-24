import type { ReactNode } from 'react';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';

/** Every state of a calendar in every direction and theme, each a named region (rule 17). */
export function ShowcaseStates({ states }: { states: readonly [string, ReactNode][] }) {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid min-w-0 gap-6 bg-card p-3 text-ink"
        >
          {states.map(([name, node]) => (
            <section key={name} aria-label={`${f.key} ${name}`} className="grid min-w-0 gap-2">
              <h3 className="text-xs font-semibold text-ink-3">{name}</h3>
              {node}
            </section>
          ))}
        </section>
      ))}
    </div>
  );
}
