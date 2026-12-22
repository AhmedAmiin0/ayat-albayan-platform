import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { lessonEndResultSchema } from '../room-state';
import { lessonReopenResultSchema } from '../room-end/room-end.schemas';
import { muteSchema, shareGrantSchema } from '../schemas';
import { lessonRecordingViewSchema, recordingStatusSchema } from './moderation.schemas';

const byRoom = z.object({ id: z.uuid() });
/** Any text: the api answers its own 404 for an identity it never minted. */
const byParticipant = byRoom.extend({ identity: z.string() });
const recordings = z.array(lessonRecordingViewSchema);
const lessonParticipant = '/lessons/:id/room/participants/:identity';
const meetingParticipant = '/meetings/:id/participants/:identity';
const tags = ['classroom'] as const;
const meetingReads = { permissions: ['meetings.read'], tags } as const;
const meetingWrites = { permissions: ['meetings.write'], tags } as const;
const moderates = { permissions: ['classroom.moderate'], tags } as const;

/** Staff controls in a lesson or meeting room, and its recordings; the writes answer 204. */
export const roomModerationRoutes = {
  removeFromLesson: defineRoute({
    method: 'POST',
    path: `${lessonParticipant}/remove`,
    params: byParticipant,
    response: 'empty',
    permissions: ['classroom.kick'], tags,
  }),
  muteInLesson: defineRoute({
    method: 'POST',
    path: `${lessonParticipant}/mute`,
    params: byParticipant,
    body: muteSchema,
    response: 'empty',
    ...moderates,
  }),
  muteInMeeting: defineRoute({
    method: 'POST',
    path: `${meetingParticipant}/mute`,
    params: byParticipant,
    body: muteSchema,
    response: 'empty',
    ...meetingWrites,
  }),
  shareInLesson: defineRoute({
    method: 'POST',
    path: `${lessonParticipant}/share`,
    params: byParticipant,
    body: shareGrantSchema,
    response: 'empty',
    ...moderates,
  }),
  shareInMeeting: defineRoute({
    method: 'POST',
    path: `${meetingParticipant}/share`,
    params: byParticipant,
    body: shareGrantSchema,
    response: 'empty',
    ...meetingWrites,
  }),
  /** Newest first, with 1-hour links to the finished files. */
  lessonRecordings: defineRoute({
    method: 'GET',
    path: '/lessons/:id/recordings',
    params: byRoom,
    response: recordings,
    permissions: ['recordings.read'], tags,
  }),
  meetingRecordings: defineRoute({
    method: 'GET',
    path: '/meetings/:id/recordings',
    params: byRoom,
    response: recordings,
    ...meetingReads,
  }),
  recordingStatus: defineRoute({
    method: 'GET',
    path: '/recordings/status',
    response: recordingStatusSchema,
    ...meetingReads,
  }),
  /** Idempotent: the first end's time; 403 end_not_open_yet (with opens_at) before it opens. */
  endLesson: defineRoute({
    method: 'POST',
    path: '/lessons/:id/end',
    params: byRoom,
    response: lessonEndResultSchema,
    permissions: ['classroom.host'], tags,
  }),
  /** Idempotent; 409 reopen_closed after ends_at, 410 join_closed for a cancelled or moved one. */
  reopenLesson: defineRoute({
    method: 'POST',
    path: '/lessons/:id/room/reopen',
    params: byRoom,
    response: lessonReopenResultSchema,
    permissions: ['classroom.host'], tags,
  }),
};
