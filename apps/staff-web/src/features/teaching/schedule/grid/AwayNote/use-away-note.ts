import { t, useClock } from '@ab/web-kit';
import { formatTimeOff, useDayZone, useLeaveLessonsOn } from '@/features/people/teachers';
import type { AwayNoteProps } from './AwayNote.types';

export function useAwayNote({ off, daysOf }: AwayNoteProps): string {
  const on = useLeaveLessonsOn();
  const { tz, readerTz } = useDayZone(daysOf?.tz);
  const clock = { ...useClock(), tz, readerTz };
  const days = daysOf && formatTimeOff(off.starts_at, off.ends_at, clock);
  const word = on ? t.hr.standIn.web.inLeave : t.schedule.dayOff;
  return [word, days, off.reason].filter(Boolean).join(' · ');
}
