import type { AyahBlock, MushafPen } from '@ab/client-core/mushaf';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface AyahRunProps {
  room: RoomMushaf;
  pen: MushafPen;
  ayah: AyahBlock;
}
