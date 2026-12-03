import { t } from '@ab/web-kit';
import type { PickedLineProps } from './PickedLine.types';

/** The picked time in the family's zone, or the hint to pick one. */
export function PickedLine({ when }: PickedLineProps) {
  if (!when) return <p className="text-xs text-ink-3">{t.lessons.newTimeHint}</p>;
  return (
    <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
      {t.booking.picked.replace('{when}', when)}
    </p>
  );
}
