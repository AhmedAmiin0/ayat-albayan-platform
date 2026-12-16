import type { MushafPen } from '@ab/client-core';
import type { MushafPage } from '@ab/shared';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface TeacherToolsProps {
  room: RoomMushaf;
  pen: MushafPen;
  page: MushafPage | undefined;
}
