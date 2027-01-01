import { StatusChip, t } from '@ab/web-kit';
import { useFreePlaceMark } from './use-free-place-mark';

/** Beside a student whose place does not use their package (R-SCH-13). */
export function FreePlaceMark() {
  const isShown = useFreePlaceMark();
  if (!isShown) return null;
  return <StatusChip tone="neutral" glyph="hollow" label={t.lessons.place.freeMark} size="sm" />;
}
