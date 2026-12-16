import type { MushafPen } from '@ab/client-core';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface AyahEndProps {
  room: RoomMushaf;
  pen: MushafPen;
  surah: number;
  ayah: number;
}
