import { fillSlots } from '@ab/client-core';
import { Button, t } from '@ab/web-kit';
import type { JuzListProps } from './JuzList.types';

/** The 30 juz as toggles; one the track already has is marked and disabled. */
export function JuzList({ choices, onToggle }: JuzListProps) {
  const p = t.reports.v2.picker;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {choices.map((c) => (
        <li key={c.juz} className="grid">
          <Button
            type="button"
            variant="secondary"
            aria-pressed={c.on}
            disabled={c.onTrack}
            onClick={() => onToggle(c.juz)}
            className="justify-start aria-pressed:border-primary aria-pressed:bg-lapis-wash"
          >
            <span className="tabular-nums">{fillSlots(p.juzItem, { juz: c.juz })}</span>{' '}
            <span className="flex-1 text-start text-ink-2">{c.name}</span>{' '}
            {c.onTrack && <span className="text-xs text-ink-3">{p.onTrack}</span>}
          </Button>
        </li>
      ))}
    </ul>
  );
}
