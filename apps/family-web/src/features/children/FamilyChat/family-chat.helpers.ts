import {
  lessonResourcesApi,
  meetingRefusal,
  refusedByTheClock,
  resourceUrlOf,
  type ResourceRef,
} from '@ab/client-core';
import { lessonWhenAt, type PortalJoinTarget } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import type { QueryClient } from '@tanstack/react-query';
import { call, classroomErrorText, openAfter, portalJoinTargetQuery, t } from '@ab/web-kit';
import type { MeetingAttempt } from '@ab/web-kit';
import { joinLine } from '@/features/join';
import type { ChatFailures, MeetingAttemptState } from './FamilyChat.types';

const resources = lessonResourcesApi(call);

/** A join target with no link to open: its line says why (early, ended, no link yet). */
export class NoWayIn extends Error {
  readonly target: PortalJoinTarget;

  constructor(target: PortalJoinTarget) {
    super('no_way_in');
    this.target = target;
  }
}

/**
 * A link read after the tap, opened in a tab the tap itself opened (a later one is blocked). A
 * failure stays in the mutation that read the link, which says it under the lesson bar.
 */
export function inNewTab(getUrl: () => Promise<string>): void {
  openAfter(getUrl).catch(() => undefined);
}

/** The lesson's way in from its join target, as a WhatsApp join link's (docs/71 Part 3). */
export async function lessonUrl(client: QueryClient, lessonId: string): Promise<string> {
  const target = await client.query(portalJoinTargetQuery(lessonId));
  if (target.url) return target.url;
  throw new NoWayIn(target);
}

/** A resource card's signed link, read from its lesson's list; a removed one fails. */
export async function resourceUrl(
  client: QueryClient,
  ref: ResourceRef & { studentId: string },
): Promise<string> {
  const ids = { studentId: ref.studentId, lessonId: ref.lessonId };
  const list = await client.query(resources.portalListQuery(ids));
  const url = resourceUrlOf(list, ref.resourceId);
  if (url) return url;
  throw new Error('resource_gone');
}

type Clock = Omit<ClockOptions, 'tz'>;

const lessonText = (error: Error, clock: Clock): string =>
  error instanceof NoWayIn ? joinLine(error.target, clock) : classroomErrorText(error);

const whenOn = (clock: ClockOptions) => (iso: string) => lessonWhenAt(new Date(iso), clock);

/** A refused meeting join in a meeting's words: the lesson's bar beside it may be running. */
export function meetingError(error: Error | null, clock: ClockOptions): string | null {
  const text = { words: t.meetings.internal.refusal, whenText: whenOn(clock) };
  return error && (meetingRefusal(error, text) ?? classroomErrorText(error));
}

const named = (startsAt: string | null, reason: string, clock: ClockOptions): string =>
  startsAt
    ? t.meetingLive.refusedAt.replace('{when}', whenOn(clock)(startsAt)).replace('{reason}', reason)
    : t.meetingLive.refusedOther.replace('{reason}', reason);

/** The last meeting pressed, for a bar that may show another one; null before the first press. */
export function meetingAttempt(p: MeetingAttemptState, clock: ClockOptions): MeetingAttempt | null {
  if (!p.join) return null;
  const reason = meetingError(p.error, clock);
  return {
    meetingId: p.join.meetingId,
    namedError: reason && named(p.join.startsAt, reason, clock),
    outdatedFromMs: refusedByTheClock(p.error) ? p.refusedAtMs : null,
  };
}

/** The words under the lesson bar for the open that failed; null when none did. */
export function chatError(failed: ChatFailures, clock: Clock): string | null {
  const texts: [Error | null, (error: Error) => string][] = [
    [failed.resource, () => t.portal.fileFailed],
    [failed.lesson, (error) => lessonText(error, clock)],
  ];
  return texts.flatMap(([error, text]) => (error ? [text(error)] : []))[0] ?? null;
}
