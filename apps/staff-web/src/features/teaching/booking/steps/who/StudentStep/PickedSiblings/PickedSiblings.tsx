import { Ltr, t } from '@ab/web-kit';
import type { PickedSiblingsProps } from './PickedSiblings.types';

export function PickedSiblings({ primary, siblings, isPicked, onToggle }: PickedSiblingsProps) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">{t.booking.studentsPicked}</legend>
      <label className="flex min-h-11 items-center gap-2.5">
        <input type="checkbox" checked disabled className="size-4 accent-[var(--lapis)]" />
        <span className="font-semibold">{primary.name}</span>
        {primary.code && <Ltr className="text-xs text-ink-3">{primary.code}</Ltr>}
      </label>
      {siblings.map((s) => (
        <label key={s.id} className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            checked={isPicked(s.id)}
            onChange={() => onToggle(s)}
            className="size-4 accent-[var(--lapis)]"
          />
          <span>{s.name}</span>
          {s.code && <Ltr className="text-xs text-ink-3">{s.code}</Ltr>}
        </label>
      ))}
      {siblings.length > 0 && <p className="text-xs text-ink-3">{t.students.siblings}</p>}
    </fieldset>
  );
}
