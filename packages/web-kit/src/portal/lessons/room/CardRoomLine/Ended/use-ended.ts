import { clockOf } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import type { Props } from './Ended.types';

export function useEnded({ at, tz }: Props) {
  const time = clockOf(new Date(at), { ...useClock(), tz });
  return { time };
}
