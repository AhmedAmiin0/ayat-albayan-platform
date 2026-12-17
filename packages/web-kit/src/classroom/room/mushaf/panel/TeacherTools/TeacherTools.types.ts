import type { MushafPen } from '@ab/client-core/mushaf';
import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface TeacherToolsProps {
  room: RoomMushaf;
  pen: MushafPen;
  page: MushafPage | undefined;
}
