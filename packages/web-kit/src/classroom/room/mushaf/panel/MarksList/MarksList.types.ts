import type { MarkKind, WordKey } from '@ab/shared';
import type { MushafPage } from '@ab/shared/mushaf';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface MarksListProps {
  room: RoomMushaf;
  /** The page on screen: a marked word's text when it is on it. */
  page: MushafPage | undefined;
}

export interface MarkRow {
  word: WordKey;
  kind: MarkKind;
  text: string;
  label: string;
}
