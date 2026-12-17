import type { MushafPen } from '@ab/client-core/mushaf';
import type { WordKey } from '@ab/shared';
import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface PageTextProps {
  room: RoomMushaf;
  pen: MushafPen;
  page: MushafPage;
  /** The mushaf font's family once it is loaded; the system face until then. */
  face: string | undefined;
}

/** One piece of a verse paragraph: a word, or the ayah end mark after a verse's words. */
export type PageRunItem =
  | { type: 'word'; key: WordKey; text: string }
  | { type: 'end'; key: string; surah: number; ayah: number };
