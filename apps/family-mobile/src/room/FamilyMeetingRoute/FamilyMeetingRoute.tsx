import type { ComponentProps } from 'react';
import { RoomNotice, RoomScreen } from '@ab/mobile-kit/room';
import { t } from '@ab/mobile-kit';
import { back } from '@/room/FamilyRoomRoute/family-room-route.helpers';
import type { MeetingNotice } from './FamilyMeetingRoute.types';
import { useFamilyMeetingRoute } from './use-family-meeting-route';

const NOTICES: Readonly<Record<MeetingNotice, ComponentProps<typeof RoomNotice>>> = {
  missing: { testID: 'room-unavailable', message: t.mobileRoom.missing, onBack: back },
  loading: { testID: 'room-loading', message: t.mobileRoom.connecting, busy: true },
  sdkFailed: { testID: 'room-sdk-failed', message: t.mobileRoom.sdkFailed, onBack: back },
};

/**
 * app/meeting/[id]?student=…: a meeting the child was invited to (docs/72 Part 7 item 8), in the
 * kit's room as a guest; the join is the portal's, so another family's meeting never opens.
 */
export function FamilyMeetingRoute() {
  const { notice, room, backSource } = useFamilyMeetingRoute();
  if (!room) return <RoomNotice {...NOTICES[notice]} />;
  return (
    <RoomScreen
      platform={room.platform}
      target={room.target}
      fetchJoin={room.fetchJoin}
      onExit={back}
      backSource={backSource}
    />
  );
}
