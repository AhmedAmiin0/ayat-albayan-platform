import type { ScheduleStatus } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import type { DayEmptyKind } from './CompactDay.types';

/** A picked status pill every row shares hides the rows' own status word. */
export const sharedStatus = (status: ScheduleStatus): boolean =>
  status === 'scheduled' || status === 'confirmed';

const KINDS: readonly (readonly [
  DayEmptyKind,
  (o: { read: boolean; failed: boolean }) => boolean,
])[] = [
  ['empty', (o) => o.read],
  ['error', (o) => o.failed],
];

export const emptyKind = (o: { read: boolean; failed: boolean }): DayEmptyKind =>
  KINDS.find(([, holds]) => holds(o))?.[0] ?? 'loading';

/** A pill that hides the day's lessons says so; else the screen's own empty words. */
export const emptyWords = (o: { hidden: boolean; title: string }): string =>
  o.hidden ? t.sales.academySchedule.status.empty : o.title;
