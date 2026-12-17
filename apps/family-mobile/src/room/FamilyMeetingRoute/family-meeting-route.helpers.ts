import { t } from '@ab/mobile-kit';
import { credentialsOf, type RoomNotice, type RoomPlatform } from '@ab/mobile-kit/room';
import type { ComponentProps } from 'react';
import type { RoomTarget } from '@ab/schedule';
import { z } from 'zod';
import { portalSend } from '@/portal';
import { back } from '@/room/FamilyRoomRoute/family-room-route.helpers';
import type { PortalMeetingRef } from '@ab/shared';
import type { MeetingNotice } from './FamilyMeetingRoute.types';

const enc = encodeURIComponent;

/** app/meeting/[id]: the meeting's room, full screen over the app. */
export const meetingHref = ({ studentId, meetingId }: PortalMeetingRef): string =>
  `/meeting/${enc(meetingId)}?student=${enc(studentId)}`;

const meetingParams = z.object({ id: z.uuid(), student: z.uuid() });

/** The route's params, checked (rule 12); null for a bad or stale link. */
export function parseMeetingParams(params: unknown): PortalMeetingRef | null {
  const parsed = meetingParams.safeParse(params);
  return parsed.success ? { meetingId: parsed.data.id, studentId: parsed.data.student } : null;
}

/** The join on the portal's route, for the screen's first join and its retries. */
export const meetingJoinFor = (studentId: string) => async (target: RoomTarget) =>
  credentialsOf(await portalSend.meetingJoin({ studentId, meetingId: target.id }));

interface NativeRead {
  isPending: boolean;
  data?: RoomPlatform | null | undefined;
}

/** Null once the room can show. */
export function meetingNotice(
  link: PortalMeetingRef | null,
  native: NativeRead,
): MeetingNotice | null {
  if (!link) return 'missing';
  if (native.isPending) return 'loading';
  return native.data ? null : 'sdkFailed';
}

/** Each notice's words and way back. */
export const NOTICES: Readonly<Record<MeetingNotice, ComponentProps<typeof RoomNotice>>> = {
  missing: { testID: 'room-unavailable', message: t.mobileRoom.missing, onBack: back },
  loading: { testID: 'room-loading', message: t.mobileRoom.connecting, busy: true },
  sdkFailed: { testID: 'room-sdk-failed', message: t.mobileRoom.sdkFailed, onBack: back },
};
