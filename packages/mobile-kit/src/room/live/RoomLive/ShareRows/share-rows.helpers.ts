import type { RoomScreenShare } from '../../../screen-share';

/** A running share keeps its stop, and a line or failure keeps the button it speaks about. */
export const screenPinned = (own: Pick<RoomScreenShare['own'], 'offer' | 'notice' | 'failed'>) =>
  own.offer === 'stop' || own.notice !== null || own.failed;

interface Fold {
  /** A page or the board holds the stage, or the microphone card is up. */
  folded: boolean;
  open: boolean;
  pinned: boolean;
  /** What «more» would reveal. */
  hidden: { video: boolean; board: boolean; screen: boolean };
}

const display = (on: boolean) => (on ? ('flex' as const) : ('none' as const));

/** «More» only when it has something to reveal; the folded rows show while it is open. */
export function foldRows({ folded, open, pinned, hidden }: Fold) {
  const hides = folded && !open;
  return {
    more: folded && (hidden.video || hidden.board || hidden.screen),
    extra: display(!hides),
    screen: display(!hides || pinned),
  };
}
