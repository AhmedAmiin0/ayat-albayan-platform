import type {
  LayoutRectangle,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ViewToken,
} from 'react-native';
import { type, CHIP_BOX, CHIP_MARGIN, chipCovered } from '@ab/mobile-kit';
import type { Live, Sync } from './day-band.types';
import { dayLabel } from '@/inbox/messages/days/day-label';
import { type DayRow, separatorsOf, topmost } from '@/inbox/messages/days/day-separators';

type Scroll = NativeSyntheticEvent<NativeScrollEvent>;

/** The pill's height before the floating one was measured: DayChip's line, padding and border. */
const chipGuess = (fontScale: number) => type.lineHeight(type.size['2xs']) * fontScale + CHIP_BOX;

const topLabel = (tokens: readonly ViewToken<DayRow>[]) => {
  const top = topmost(tokens);
  return top ? dayLabel(top.created_at) : null;
};

/** Whether an inline separator on screen covers the floating day's place (chipCovered). */
function coveredNow(l: Live): boolean {
  const seps = separatorsOf(l, l.tokens);
  const chip = l.chip || chipGuess(l.fontScale);
  return (
    l.view !== null &&
    chipCovered({ frames: l.frames, seps, view: l.view, chip, label: topLabel(l.tokens) })
  );
}

/**
 * The list's handlers over one live state (the cells' frames, the rows on screen, the list's offset
 * and length): each one updates it and checks again. `viewable` also gives the topmost row's day
 * (the floating label); `sync` takes the rows as they are now.
 */
export function dayBand(loaded: Sync, setCovered: (covered: boolean) => void) {
  const live: Live = { ...loaded, frames: new Map(), tokens: [], view: null, chip: 0 };
  const check = () => setCovered(coveredNow(live));
  return {
    sync: (now: Sync) => {
      Object.assign(live, now);
      check();
    },
    viewable: (tokens: readonly ViewToken<DayRow>[]): string | null => {
      live.tokens = tokens;
      check();
      return topLabel(tokens);
    },
    scroll: ({ nativeEvent: { contentOffset, layoutMeasurement } }: Scroll) => {
      live.view = { offset: contentOffset.y, length: layoutMeasurement.height };
      check();
    },
    /** The list's own size (before any scroll, or the keyboard shrinking it at rest). */
    layout: ({ height }: LayoutRectangle) => {
      live.view = { offset: live.view?.offset ?? 0, length: height };
      check();
    },
    frame: (key: string, frame: LayoutRectangle | null) => {
      if (frame) live.frames.set(key, { y: frame.y, height: frame.height });
      else live.frames.delete(key);
      check();
    },
    chip: ({ height }: LayoutRectangle) => {
      live.chip = Math.max(0, height - 2 * CHIP_MARGIN);
      check();
    },
  };
}
