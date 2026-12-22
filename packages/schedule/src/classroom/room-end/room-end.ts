import { isClosedLesson } from '../../lessons';
import type { ReopenVerdict } from './room-end.schemas';
import type { EndAt, EndWindow, ReopenLesson } from './room-end.types';

/** The registry default of settings.end_for_all_before_min. */
export const DEFAULT_END_BEFORE_MIN = 10;

const MIN_MS = 60_000;

/**
 * The instant «إنهاء الحلقة للجميع» opens: N minutes before ends_at. Before it a mistaken tap
 * cannot drop the family out of a running lesson; «غادر» stays the way out.
 */
export const endOpensAt = (lesson: { ends_at: string }, beforeMin: number): string =>
  new Date(Date.parse(lesson.ends_at) - beforeMin * MIN_MS).toISOString();

export function endWindow(lesson: { ends_at: string }, at: EndAt): EndWindow {
  const opens_at = endOpensAt(lesson, at.beforeMin);
  return { open: at.now.getTime() >= Date.parse(opens_at), opens_at };
}

const timeRuns = (lesson: ReopenLesson, now: Date): boolean =>
  now.getTime() < Date.parse(lesson.ends_at);

/** A room ended for everyone may reopen only while its lesson is held and its time runs. */
export function reopenVerdict(lesson: ReopenLesson, now: Date): ReopenVerdict {
  if (isClosedLesson(lesson.status)) return 'closed';
  return timeRuns(lesson, now) ? 'ok' : 'over';
}

/** ends_at while the room may reopen, else null: the ended screen's reopen and retry offers. */
export const reopenUntil = (lesson: ReopenLesson, now: Date): string | null =>
  reopenVerdict(lesson, now) === 'ok' ? lesson.ends_at : null;
