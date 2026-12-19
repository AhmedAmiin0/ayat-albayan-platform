import type { RoomLiveProps } from '../RoomLive.types';

export type RoomStageProps = Pick<
  RoomLiveProps,
  'snap' | 'Video' | 'controls' | 'mushaf' | 'books' | 'board'
>;

export type StageKind = 'board' | 'book' | 'mushaf' | 'grid';

/** What decides the stage: the board open, a book shared and readable, the mushaf page shared. */
export interface StageShown {
  board: Pick<RoomStageProps['board'], 'shown'>;
  books: Pick<RoomStageProps['books'], 'open' | 'access'>;
  mushaf: Pick<RoomStageProps['mushaf'], 'open'>;
}
