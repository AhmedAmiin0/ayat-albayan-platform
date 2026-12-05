import { lessonWait, lessonWaitText, type LessonWait } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { WaitInput } from './LessonAction.types';

/** The countdown already says when the window opens. */
const saidByCountdown = (wait: LessonWait, counted: boolean | undefined): boolean =>
  counted === true && wait === 'opensAt';

/**
 * What stands in for the button: undefined = the button; null = nothing (the card's countdown
 * says it); else the line why there is none yet or any more.
 */
export function waitText({ props, clock }: WaitInput): string | null | undefined {
  const { lesson, now, tz, counted } = props;
  const wait = lessonWait(lesson, now);
  if (!wait) return undefined;
  if (saidByCountdown(wait, counted)) return null;
  return lessonWaitText(wait, lesson, { words: t.portal, clock: { ...clock, tz } });
}
