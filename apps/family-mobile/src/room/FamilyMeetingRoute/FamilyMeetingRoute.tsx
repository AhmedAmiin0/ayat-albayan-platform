import { RoomNotice, RoomScreen } from '@ab/mobile-kit/room';
import { back } from '@/room/FamilyRoomRoute/family-room-route.helpers';
import { useFamilyMeetingRoute } from './use-family-meeting-route';

/**
 * app/meeting/[id]?student=…: a meeting the child was invited to (docs/72 Part 7 item 8), in the
 * kit's room as a guest; the join is the portal's, so another family's meeting never opens.
 */
export function FamilyMeetingRoute() {
  const { notice, room, backSource } = useFamilyMeetingRoute();
  if (!room) return <RoomNotice {...notice} />;
  return (
    <RoomScreen
      key={room.target.id}
      platform={room.platform}
      target={room.target}
      fetchJoin={room.fetchJoin}
      tz={room.tz}
      onExit={back}
      backSource={backSource}
    />
  );
}
