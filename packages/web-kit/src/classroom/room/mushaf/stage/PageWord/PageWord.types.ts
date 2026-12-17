import type { MushafPen } from '@ab/client-core/mushaf';
import type { WordKey } from '@ab/shared';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface PageWordProps {
  room: RoomMushaf;
  pen: MushafPen;
  word: WordKey;
  text: string;
}
