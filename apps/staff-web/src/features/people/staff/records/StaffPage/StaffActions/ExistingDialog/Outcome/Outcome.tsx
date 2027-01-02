import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import type { OutcomeProps } from './Outcome.types';

/** How many were added, and by name whoever was left out and why. */
export function Outcome({ outcome, said }: OutcomeProps) {
  const E = t.hr.existing;
  const { added, skipped } = outcome;
  return (
    <>
      <p ref={said} tabIndex={-1} className="font-semibold">
        {added === 0 ? E.nobodyAdded : counted(E.added, added)}
      </p>
      {skipped.length > 0 && (
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold text-ink-2">{E.skipped}</h3>
          <ul className="grid gap-2">
            {skipped.map(({ key, name, reason }) => (
              <li key={key} className="grid border-b border-rule pb-2">
                <span className="font-semibold">{name}</span>
                <span className="text-sm text-ink-2">{t.hr.staff.importSkips[reason]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
