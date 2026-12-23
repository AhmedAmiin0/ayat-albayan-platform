import type { RoomScreenShare } from '../../../screen-share';

/** A running share keeps its stop, and a line or failure keeps the button it speaks about. */
export const screenPinned = (own: Pick<RoomScreenShare['own'], 'offer' | 'notice' | 'failed'>) =>
  own.offer === 'stop' || own.notice !== null || own.failed;

interface Hidden {
  video: boolean;
  board: boolean;
  screen: boolean;
}

/** «More» only when it has something to reveal. */
export const hasMore = (hidden: Hidden) => hidden.video || hidden.board || hidden.screen;
