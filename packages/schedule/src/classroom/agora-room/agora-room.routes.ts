import { defineRoute } from '@ab/core';
import {
  agoraPassSchema,
  agoraPeopleSchema,
  agoraScreenGrantSchema,
  agoraScreenRequestSchema,
  agoraTokenSchema,
} from './agora-room.schemas';

const seat = { isPublic: true, tags: ['classroom'] } as const;

/**
 * The seat routes of a room on Agora (docs/82 §2). No login: the pass of the join, in the body,
 * is the proof. All answer 401 pass_invalid, 403 removed_from_room, 410 lesson_ended or
 * meeting_ended, and 409 room_moved once the room is on LiveKit; `token` and `screen` also 410
 * join_closed, for who left a lesson and comes back after its window.
 */
export const agoraRoomRoutes = {
  /** Who holds each uid: names and roles come from here, never from a peer's message. */
  people: defineRoute({
    method: 'POST',
    path: '/public/classroom/agora/people',
    body: agoraPassSchema,
    response: agoraPeopleSchema,
    ...seat,
  }),
  /** A new token for the seat's own uid, before the current one ends. */
  token: defineRoute({
    method: 'POST',
    path: '/public/classroom/agora/token',
    body: agoraPassSchema,
    response: agoraTokenSchema,
    ...seat,
  }),
  /** The token of the seat's second client; also 403 share_not_allowed. */
  screen: defineRoute({
    method: 'POST',
    path: '/public/classroom/agora/screen',
    body: agoraScreenRequestSchema,
    response: agoraScreenGrantSchema,
    ...seat,
  }),
};
