import { instant } from '@ab/core';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../../../core/http';
import type { MeetingRefusalText } from './meeting-refusal.types';

const early = z.object({ opens_at: instant });

const notOpen = (e: ApiError, p: MeetingRefusalText): string => {
  const body = early.safeParse(e.body);
  return body.success
    ? p.words.notOpenAt.replace('{when}', p.whenText(body.data.opens_at))
    : p.words.notOpen;
};

type Line = (e: ApiError, p: MeetingRefusalText) => string;

const LINES: Readonly<Record<string, Line | undefined>> = {
  join_not_open_yet: notOpen,
  join_closed: (_e, p) => p.words.closed,
  forbidden: (_e, p) => p.words.forbidden,
};

/** A guard's bare 403 carries no code. */
const codeOf = (e: ApiError): string => apiErrorCode(e) ?? (e.status === 403 ? 'forbidden' : '');

const BY_THE_CLOCK: ReadonlySet<string> = new Set([
  'join_not_open_yet',
  'join_closed',
  'meeting_ended',
]);

/** Refused for the hour alone: untrue again once a newer read offers the meeting. */
export const refusedByTheClock = (e: unknown): boolean => BY_THE_CLOCK.has(apiErrorCode(e) ?? '');

/** A refused meeting join in a meeting's words, never a lesson's; null for any other failure. */
export const meetingRefusal = (e: unknown, p: MeetingRefusalText): string | null =>
  e instanceof ApiError ? (LINES[codeOf(e)]?.(e, p) ?? null) : null;
