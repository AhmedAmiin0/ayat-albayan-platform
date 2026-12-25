import { t, tzCity } from '@ab/web-kit';
import type { ZoneLineProps } from './ZoneLine.types';

/** Hours in the reader's zone stand beside the days of a leave, which are the teacher's. */
export function ZoneLine({ tz }: ZoneLineProps) {
  return (
    <p className="mb-2 text-xs text-ink-2">
      {t.schedule.zoneNote.replace('{city}', tzCity(tz) ?? tz)}
    </p>
  );
}
