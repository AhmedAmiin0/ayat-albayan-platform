import { isNoAnswer } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { TeacherJoinTarget } from '@ab/shared';
import { whenIn, type ViewerClock } from '@/core/lib/clock';
import type { LinkFailure } from '@/core/links/link-failure.types';

type Target = TeacherJoinTarget | undefined;

export const lessonIdOf = (target: Target): string | null =>
  target?.where === 'classroom' ? target.lesson_id : null;

const opensAtOf = (target: Target): string | null =>
  target?.where === 'external' ? (target.opens_at ?? null) : null;

/** Our own room is waited for in the app, so its web page is no address to open. */
export const externalOf = (target: Target): string | null =>
  target?.where === 'external' && opensAtOf(target) === null ? target.url : null;

export function notOpenText(target: Target, { tz, cycle }: ViewerClock): string | null {
  const opensAt = opensAtOf(target);
  if (opensAt === null) return null;
  return t.appLinks.lessonNotOpen.replace('{when}', whenIn(new Date(opensAt), tz, cycle));
}

interface Way {
  url: string;
  onRetry: () => void;
}

/** Only the api's own refusal says the link is old; no answer says nothing about it. */
export function failureOf(error: unknown, { url, onRetry }: Way): LinkFailure | null {
  if (error === null) return null;
  return isNoAnswer(error) ? { url, reason: 'lessonNotOpened', onRetry } : { url };
}
