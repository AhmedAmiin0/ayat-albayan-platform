// Test fixtures of the Agora engine (not shipped; excluded from the build by *.fakes.ts).
import { lessonRoomName, meetingRoomName } from '@ab/schedule';
import type { AgoraEnv } from '@/config/env/env.agora';
import type { Seat } from './seats';

export const AGORA: AgoraEnv = {
  appId: '0123456789abcdef0123456789abcdef',
  appCertificate: 'fedcba9876543210fedcba9876543210',
  customerId: 'customer-1',
  customerSecret: 'customer-secret-1',
  webhookSecret: 'webhook-secret-1',
};
export const LESSON_ID = '00000000-0000-4000-8000-0000000000d1';
export const MEETING_ID = '00000000-0000-4000-8000-0000000000e1';
export const LESSON_ROOM = lessonRoomName(LESSON_ID);
export const MEETING_ROOM = meetingRoomName(MEETING_ID);
export const NOW = new Date('2026-10-05T16:05:00.000Z');

export const seat = (over: Partial<Seat> = {}): Seat => ({
  uid: 1001,
  screen_uid: 2001,
  room: LESSON_ROOM,
  identity: 'guest-0123456789ab',
  name: 'سهيلة',
  role: 'guest',
  share_allowed: false,
  screen_kind: null,
  retired_screens: [],
  removed_at: null,
  ...over,
});
