import type { RescheduleScope } from '@ab/schedule';
import { t } from '@ab/web-kit';

const DONE: Record<RescheduleScope, string> = {
  one: t.lessons.cancelled,
  rule: t.lessons.seriesCancelled,
};

export const cancelTitle = (correcting: boolean): string =>
  correcting ? t.lessons.correct.title : t.lessons.cancelTitle;

export const cancelDone = (correcting: boolean, scope: RescheduleScope): string =>
  correcting ? t.lessons.correct.done : DONE[scope];
