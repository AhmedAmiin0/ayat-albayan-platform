import { useServerNow } from '@ab/client-core';
import { packagePerWeek } from '@ab/money';
import { wallParts } from '@ab/schedule';
import { fromPicks, picksOf } from '@/booking/shared/picks';
import type { PackageTimesProps } from './PackageTimes.types';

/** A package: a date and a time per day, from today in the family's zone. */
export function usePackageTimes({ draft, patch, onNext }: PackageTimesProps) {
  const now = useServerNow().toISOString();
  const onChange = (picks: string[]) => patch(fromPicks(picks));
  const multi = { picks: picksOf(draft), onChange, onNext };
  const opens = wallParts(now, draft.tz).date;
  const start = packagePerWeek(draft.pkg) ?? 1;
  return { multi, opens, start };
}
