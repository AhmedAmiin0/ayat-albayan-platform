import type { MarkKind, WordKey } from '@ab/shared';
import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '../../room/room-mushaf.types';

export interface MarksListProps {
  room: RoomMushaf;
  /** The page on screen: a marked word's text when it is on it. */
  page: MushafPage | undefined;
  /** The mushaf font's family once loaded. */
  face: string | undefined;
}

export interface MarkRow {
  word: WordKey;
  kind: MarkKind;
  text: string;
  label: string;
}
