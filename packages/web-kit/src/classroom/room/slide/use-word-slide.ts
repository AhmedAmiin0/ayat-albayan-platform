import { useRef, type PointerEvent } from 'react';
import type { Press, WordSlideInput, WordSlideProps } from './word-slide.types';
import {
  isPrimaryPress,
  isReleased,
  isTouch,
  onNextPress,
  pathTo,
  pointOf,
  wayOf,
  wordUnder,
} from './word-slide.helpers';

/** The page still scrolls up and down and pinches; a sideways finger is the slide's. */
const LOOK = 'touch-pan-y touch-pinch-zoom select-none';
/** The browser's own click follows the up at once; a later click is a new press. */
const CLICK_AFTER_MS = 400;

/** The press reaches a word: the second one starts the slide, and then the first is set too. */
function reach(now: Press, word: string | null, slide: WordSlideInput['slide']): void {
  if (word === null || word === now.word) return;
  if (now.word !== null) {
    if (!now.sliding) slide(now.word);
    now.sliding = true;
    slide(word);
  }
  now.word = word;
}

function pressOf(e: PointerEvent<HTMLElement>, { page, attribute }: WordSlideInput): Press {
  const at = pointOf(e);
  const word = wordUnder(e.currentTarget, at, attribute);
  return { pointer: e.pointerId, page, at, word, sliding: false, kept: false, waits: isTouch(e) };
}

/** What lies under the pointer's way since the last event; null is no word. */
const wordsTo = (
  now: Press,
  e: PointerEvent<HTMLElement>,
  attribute: WordSlideInput['attribute'],
) => pathTo(now.at, pointOf(e)).map((at) => wordUnder(e.currentTarget, at, attribute));

/** A finger that has not moved far enough to tell a slide from a scroll; then it waits no more. */
function stillWaits(now: Press, e: PointerEvent<HTMLElement>): boolean {
  now.waits = now.waits && wayOf(now.at, pointOf(e)) === 'still';
  return now.waits;
}

/** The browser takes a finger that moves up or down for scrolling, but only after some moves. */
const scrolls = (now: Press, e: PointerEvent<HTMLElement>): boolean =>
  now.waits && wayOf(now.at, pointOf(e)) === 'scroll';

const isOver = (now: Press, e: PointerEvent<HTMLElement>, page: number): boolean =>
  isReleased(e) || now.page !== page || scrolls(now, e);

/** Kept from the slide's start, so a release beside the page still ends it here. */
function keepPointer(now: Press, e: PointerEvent<HTMLElement>): void {
  if (!now.sliding || now.kept) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  now.kept = true;
}

/**
 * Marking by sliding, on a page's wrapper (docs/82 §5): the primary pointer names each word it
 * crosses. It starts at the second word, so a press that stays on one word is still that word's
 * own tap; the words stay buttons, so keyboard and screen reader use does not change. A finger must
 * first go sideways, and a second one ends the press: scrolling and pinching mark nothing.
 */
export function useWordSlide(input: WordSlideInput): WordSlideProps {
  const press = useRef<Press | null>(null);
  const quietUntil = useRef(0);
  const finish = () => {
    if (press.current?.sliding) input.end?.();
    press.current = null;
  };
  const start = (e: PointerEvent<HTMLElement>) => {
    const now = pressOf(e, input);
    quietUntil.current = 0;
    press.current = now;
    if (!isTouch(e)) return;
    onNextPress(() => {
      if (press.current === now) finish();
    });
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const now = press.current;
    if (now?.pointer !== e.pointerId) return;
    if (isOver(now, e, input.page)) {
      finish();
      return;
    }
    if (stillWaits(now, e)) return;
    wordsTo(now, e, input.attribute).forEach((word) => reach(now, word, input.slide));
    now.at = pointOf(e);
    keepPointer(now, e);
  };
  if (!input.on) return {};
  return {
    className: LOOK,
    onPointerDown: (e) => {
      if (isPrimaryPress(e)) start(e);
    },
    onPointerMove: move,
    onPointerUp: (e) => {
      if (press.current?.pointer !== e.pointerId) return;
      if (press.current.sliding) quietUntil.current = e.timeStamp + CLICK_AFTER_MS;
      finish();
    },
    onPointerCancel: (e) => {
      if (press.current?.pointer === e.pointerId) finish();
    },
    onClickCapture: (e) => {
      if (e.timeStamp > quietUntil.current) return;
      quietUntil.current = 0;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
