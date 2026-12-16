import type { MushafPen } from '@ab/client-core';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import type { AyahBlock } from '@ab/web-kit/classroom/room/mushaf/stage/page-sections.types';

export interface AyahRunProps {
  room: RoomMushaf;
  pen: MushafPen;
  ayah: AyahBlock;
}
