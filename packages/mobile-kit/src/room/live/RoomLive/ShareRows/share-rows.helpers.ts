import { shape, space, type } from '../../../../theme';
import type { RoomScreenShare } from '../../../screen-share';
import type { LiveControls } from '../RoomLive.types';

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

/**
 * What the rows make room for: a card and a page together are a cause of their own. The family side
 * has two rows at most, each once the teacher allows it, so the card folds only the staff's.
 */
export function foldCause({
  grid,
  card,
  family,
}: {
  grid: boolean;
  card: boolean;
  family: boolean;
}) {
  const [alone, underCard] = grid ? [null, 'card'] : ['page', 'card and page'];
  return card && !family ? underCard : alone;
}

/** A notice about one's own microphone or camera is up. */
export const hasCard = ({ micOff, camOff }: Pick<LiveControls, 'micOff' | 'camOff'>): boolean =>
  micOff !== null || camOff !== null;

const STILL = { flexGrow: 0, flexShrink: 0 };

/**
 * Under the card a small phone has no room for every row, so the rows scroll in what is left and
 * the round buttons stay on the screen. Never lower than the first button.
 */
export const rowsBox = (givesWay: boolean, fontScale: number) =>
  givesWay
    ? {
        flexGrow: 0,
        flexShrink: 1,
        minHeight:
          space[2] + Math.max(shape.control.comfort, type.lineHeight(type.size.body) * fontScale),
      }
    : STILL;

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
