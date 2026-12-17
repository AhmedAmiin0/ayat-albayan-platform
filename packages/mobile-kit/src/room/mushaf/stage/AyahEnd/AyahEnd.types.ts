import type { MushafPen } from '@ab/client-core/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface AyahEndProps {
  room: RoomMushaf;
  pen: MushafPen;
  surah: number;
  ayah: number;
}
