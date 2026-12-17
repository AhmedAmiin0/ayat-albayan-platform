import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface GuardianWatchProps {
  room: RoomMushaf;
  page: MushafPage | undefined;
}
