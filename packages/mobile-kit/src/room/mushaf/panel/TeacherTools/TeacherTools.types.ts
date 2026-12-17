import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface TeacherToolsProps {
  room: RoomMushaf;
  page: MushafPage | undefined;
  face: string | undefined;
}
