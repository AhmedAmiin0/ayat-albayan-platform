import { touchedLessonsQuery } from '@ab/client-core';
import type { TimeOff } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { useLeaveLessonsOn } from './use-leave-lessons-on';

type Days = Pick<TimeOff, 'starts_at' | 'ends_at'>;

/** A year being typed digit by digit reads as year 2, 20, 202: no leave starts then. */
const FIRST_START = Date.UTC(2000, 0, 1);
const NO_DAYS: Days = { starts_at: '', ends_at: '' };
const isTyped = ({ starts_at }: Days): boolean => Date.parse(starts_at) >= FIRST_START;

/** The person reads which lessons the days touch before anything is saved (docs/81 §5.1). */
export const isCounting = (read: ReturnType<typeof useTouchedRead>): boolean =>
  read?.isPending ?? false;

/** The booked lessons these days touch, or null with nothing to ask (part off, days not chosen). */
export function useTouchedRead(teacherId: string, days: Days | null) {
  const on = useLeaveLessonsOn();
  const { starts_at: from, ends_at: to } = days ?? NO_DAYS;
  const asked = on && isTyped(days ?? NO_DAYS);
  const read = useQuery({
    ...touchedLessonsQuery(call, { id: teacherId, from, to }),
    enabled: asked,
  });
  return asked ? read : null;
}
