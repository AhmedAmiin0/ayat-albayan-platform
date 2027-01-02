import { shape, space, type } from '../../../../theme';
import type { RoomScreenShare } from '../../../screen-share';
import type { LiveControls } from '../RoomLive.types';

/** A running share keeps its stop, and a line or failure keeps the button it speaks about. */
export const screenPinned = (own: Pick<RoomScreenShare['own'], 'offer' | 'notice' | 'failed'>) =>
  own.offer === 'stop' || own.notice !== null || own.failed;

interface Fold {
  /** A page or the board holds the stage, or a device’s card is up. */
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

type Notices = Pick<LiveControls, 'micOff' | 'camOff' | 'mutedByStaff' | 'camByStaff'>;

/** A notice about one's own microphone or camera is up, also the staff's. */
export const hasCard = ({ micOff, camOff, mutedByStaff, camByStaff }: Notices): boolean =>
  [micOff, camOff, mutedByStaff, camByStaff].some(Boolean);

const STILL = { flexGrow: 0, flexShrink: 0 };

/**
 * How much sooner the rows give way than the card's line (1). React Native shrinks parts in two
 * passes only: two that reach their least height in the same pass get their full height back, and
 * push the round buttons off the screen.
 */
const BEFORE_THE_LINE = 1000;

interface GivesWay extends Pick<Fold, 'hidden'> {
  more: boolean;
  own: Pick<RoomScreenShare['own'], 'family' | 'offer'>;
  share: { books: boolean; mushaf: boolean };
  mushaf: { canShare: boolean };
}

/**
 * The staff's rows give way, unless none shows: their least height would leave a gap. A pupil's
 * keep their height unless «more» folds them.
 */
export function rowsGiveWay({ more, own, share, mushaf, hidden }: GivesWay): boolean {
  const first = share.books || (share.mushaf && mushaf.canShare);
  const shows = [first, hidden.video, hidden.board, own.offer !== null].some(Boolean);
  return more || (shows && !own.family);
}

/** A row with one button. */
const rowHeight = (fontScale: number) =>
  space[2] + Math.max(shape.control.comfort, type.lineHeight(type.size.body) * fontScale);

/**
 * A small phone has no room for every row, so the rows scroll in what is left and the round
 * buttons stay on the screen. Never lower than one button, which with large text and a card is
 * «more» alone; the least heights of all parts together can still be more than the window has
 * (docs/35 §3).
 */
export const rowsBox = (givesWay: boolean, fontScale: number) =>
  givesWay ? { flexGrow: 0, flexShrink: BEFORE_THE_LINE, minHeight: rowHeight(fontScale) } : STILL;

interface Reveal {
  /** Height of the rows over the first one that «more» reveals. */
  above: number;
  area: number;
  fontScale: number;
}

/**
 * How far the opened rows scroll: until the first new row is whole, but never past the row after
 * «more», which itself can be out of sight.
 */
export function revealAt({ above, area, fontScale }: Reveal) {
  const row = rowHeight(fontScale);
  return Math.min(row, Math.max(0, above + row - area));
}

/**
 * «More» beside the first button. React Native starts a row's only flexible part at no width, so
 * the row wraps only while «more» is flexible too: under the card it then takes a line above, where
 * the first label would be cut. Without the card a page needs that line, so they share one.
 */
export const moreBox = (card: boolean) => ({
  flexShrink: card ? 1 : 0,
  paddingEnd: space[3],
  paddingTop: space[2],
});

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
