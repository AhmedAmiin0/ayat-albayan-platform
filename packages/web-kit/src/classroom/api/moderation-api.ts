import {
  lessonRoomSends,
  meetingCalls,
  roomModerationApi,
  type RoomModerationApi,
} from '@ab/client-core';
import { queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit/lib/http/api';
import { classroomKeys } from './classroom.keys';
import type { RoomTarget as RecordingSource } from '@ab/schedule';

const room = lessonRoomSends(call);
const moderation = roomModerationApi(call);
const meetings = meetingCalls(call);

const ROOM_PREFIX = 'lesson-';
const MEETING_PREFIX = 'meeting-';

/** The lesson id behind a room name (`lesson-<id>`, shared lessonRoomName); null for any other room. */
export function lessonIdOfRoom(room: string): string | null {
  return room.startsWith(ROOM_PREFIX) && room.length > ROOM_PREFIX.length
    ? room.slice(ROOM_PREFIX.length)
    : null;
}

/** The internal meeting id behind a room name (`meeting-<id>`, shared meetingRoomName); null for any other room. */
export function meetingIdOfRoom(room: string): string | null {
  return room.startsWith(MEETING_PREFIX) && room.length > MEETING_PREFIX.length
    ? room.slice(MEETING_PREFIX.length)
    : null;
}

/** 403 cannot_remove, 404 participant_not_found; then joins fail with removed_from_room. */
export const removeParticipant = (who: { lessonId: string; identity: string }) => room.remove(who);

/** «Reopen the lesson»: 409 reopen_closed after the lesson's end, 403 for anyone else. */
export const reopenLesson = (lessonId: string) => room.reopen(lessonId);

/** POST /meetings/:id/participants/:identity/remove: disconnects someone (no lasting block). */
export const removeMeetingParticipant = (who: { meetingId: string; identity: string }) =>
  meetings.remove(who);

/** An internal meeting only disconnects, no lasting block; `lessonId` null means no removal. */
export function kickScope(room: string): {
  lessonId: string | null;
  remove?: typeof removeParticipant;
} {
  const meetingId = meetingIdOfRoom(room);
  // A lesson room keeps useKick's default (removeParticipant).
  if (meetingId === null) return { lessonId: lessonIdOfRoom(room) };
  return {
    lessonId: meetingId,
    remove: ({ identity }) => removeMeetingParticipant({ meetingId, identity }),
  };
}

const RECORDINGS: Record<RecordingSource['kind'], RoomModerationApi['lessonRecordings']> = {
  lesson: moderation.lessonRecordings,
  meeting: moderation.meetingRecordings,
};

/**
 * GET /lessons/:id/recordings (admin, the lesson's teacher) or /meetings/:id/recordings (admin, the
 * creator): newest first as the API sends them.
 */
export const recordingsQuery = (source: RecordingSource) =>
  queryOptions({
    queryKey: classroomKeys.recordings(source.kind, source.id),
    queryFn: () => RECORDINGS[source.kind](source.id),
  });

/** GET /recordings/status: can the server record at all (RECORDING_S3_* + LiveKit)? */
export const recordingStatusQuery = queryOptions({
  queryKey: classroomKeys.recordingStatus,
  queryFn: () => moderation.recordingStatus(),
  staleTime: 5 * 60_000,
});

/** The recordings of this room: `lesson-<id>` or `meeting-<id>`; null for any other room. */
export function recordingSourceOf(room: string): RecordingSource | null {
  const meetingId = meetingIdOfRoom(room);
  if (meetingId !== null) return { kind: 'meeting', id: meetingId };
  const lessonId = lessonIdOfRoom(room);
  return lessonId === null ? null : { kind: 'lesson', id: lessonId };
}
