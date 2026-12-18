import type { RoomLiveProps } from '../RoomLive.types';

export type RoomStageProps = Pick<
  RoomLiveProps,
  'snap' | 'Video' | 'controls' | 'mushaf' | 'books'
>;

export type StageKind = 'book' | 'mushaf' | 'grid';

/** What decides the stage: a book shared and readable, the mushaf page shared. */
export interface StageShown {
  books: Pick<RoomStageProps['books'], 'open' | 'access'>;
  mushaf: Pick<RoomStageProps['mushaf'], 'open'>;
}
