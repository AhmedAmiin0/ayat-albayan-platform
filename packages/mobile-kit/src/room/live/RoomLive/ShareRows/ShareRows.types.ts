import type { RoomLiveProps } from '../RoomLive.types';

export type ShareRowsProps = Pick<
  RoomLiveProps,
  'mushaf' | 'books' | 'video' | 'board' | 'screen' | 'controls'
>;
