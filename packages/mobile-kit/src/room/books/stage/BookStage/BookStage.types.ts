import type { MushafFontPort } from '@ab/client-core/mushaf';
import type { RoomBooks } from '../../room';

export interface BookStageProps {
  room: RoomBooks;
  /** The mushaf font's loader: a typed book's verses are set in it (docs/74 Phase 2). */
  font: MushafFontPort;
}
