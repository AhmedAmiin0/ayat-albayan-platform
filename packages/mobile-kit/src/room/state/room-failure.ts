import { apiErrorCode, ApiError, meetingRefusal, viewerTz } from '@ab/client-core';
import type { RoomKind } from '@ab/schedule';
import { lessonWhenAt } from '@ab/shared';
import { clockCycle } from '../../lib/clock/clock-store/clock-store';
import { t } from '../../lib/i18n/i18n';
import { locale } from '../../lib/i18n/locale';

const errors: Record<string, string | undefined> = t.classroom.error;

/** The API's `code`, else a generic problem text. */
export const classroomError = (error: unknown): string =>
  errors[apiErrorCode(error) ?? ''] ?? errors.unknown ?? t.common.error;

const whenText = (iso: string): string =>
  lessonWhenAt(new Date(iso), { tz: viewerTz(), cycle: clockCycle(), locale });

const meetingWords = (error: unknown): string | null =>
  meetingRefusal(error, { words: t.meetings.internal.refusal, whenText });

/** The words a room of this kind has of its own; null leaves the shared line. */
const OWN_WORDS: Readonly<Record<RoomKind, (error: unknown) => string | null>> = {
  lesson: () => null,
  meeting: meetingWords,
};

const joinRefusal = (error: ApiError, kind: RoomKind): string =>
  OWN_WORDS[kind](error) ?? classroomError(error);

/** The API's refusal in the room's own words, else a generic connection failure. */
export const roomFailure = (error: unknown, kind: RoomKind): string =>
  error instanceof ApiError ? joinRefusal(error, kind) : t.classroom.error.connect_failed;
