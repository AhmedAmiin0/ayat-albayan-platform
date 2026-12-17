import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface GuardianWatchProps {
  room: RoomMushaf;
  page: MushafPage | undefined;
}
