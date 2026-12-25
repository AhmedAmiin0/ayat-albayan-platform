import { t, tzCity, useViewerTz } from '@ab/web-kit';
import { useLeaveLessonsOn } from './leave-lessons';

/**
 * Whose days a leave is entered and shown in: the teacher's own while the leave part is on
 * (docs/81 §5), else this browser's. `readerTz` is the zone of the other hours on these pages;
 * an undefined one is the browser's.
 */
export function useDayZone(teacherTz: string | undefined) {
  const on = useLeaveLessonsOn();
  const viewerTz = useViewerTz();
  const tz = on ? teacherTz : undefined;
  const hint = tz
    ? t.hr.standIn.web.zoneHint.replace('{city}', tzCity(tz) ?? tz)
    : t.availability.timeOffTzHint;
  return { tz, readerTz: on ? viewerTz : undefined, hint };
}
