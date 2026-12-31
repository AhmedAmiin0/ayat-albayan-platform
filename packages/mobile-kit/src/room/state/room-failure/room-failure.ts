import { apiErrorCode, ApiError, meetingRefusal, viewerTz } from '@ab/client-core';
import type { RoomKind } from '@ab/schedule';
import { lessonWhenAt } from '@ab/shared';
import { clockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import type { RefusedRoom } from './room-failure.types';

const errors: Record<string, string | undefined> = t.classroom.error;

/** The API's `code`, else a generic problem text. */
export const classroomError = (error: unknown): string =>
  errors[apiErrorCode(error) ?? ''] ?? errors.unknown ?? t.common.error;

const whenIn = (tz: string) => (iso: string) =>
  lessonWhenAt(new Date(iso), { tz, cycle: clockCycle(), locale });

const meetingWords = (error: unknown, tz = viewerTz()): string | null =>
  meetingRefusal(error, { words: t.meetings.internal.refusal, whenText: whenIn(tz) });

/** The words a room of this kind has of its own; null leaves the shared line. */
const OWN_WORDS: Readonly<Record<RoomKind, (error: unknown, tz?: string) => string | null>> = {
  lesson: () => null,
  meeting: meetingWords,
};

const joinRefusal = (error: ApiError, { kind, tz }: RefusedRoom): string =>
  OWN_WORDS[kind](error, tz) ?? classroomError(error);

/** The API's refusal in the room's own words, else a generic connection failure. */
export const roomFailure = (error: unknown, room: RefusedRoom): string =>
  error instanceof ApiError ? joinRefusal(error, room) : t.classroom.error.connect_failed;
