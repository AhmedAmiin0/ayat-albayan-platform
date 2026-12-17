import type { MushafPen } from '@ab/client-core/mushaf';
import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface PageTextProps {
  room: RoomMushaf;
  pen: MushafPen;
  page: MushafPage;
  /** The mushaf font's family once it is loaded; the system face until then. */
  face: string | undefined;
}
