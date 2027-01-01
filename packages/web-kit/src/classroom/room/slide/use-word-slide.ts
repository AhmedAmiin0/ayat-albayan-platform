import { useRef, type PointerEvent } from 'react';
import type { Press, Release, SlideHere, WordSlideInput, WordSlideProps } from './word-slide.types';
import {
  isHeldTap,
  isMouse,
  isPrimaryPress,
  isReleased,
  isSlidesClick,
  onNextPress,
  pathTo,
  pointOf,
  wayOf,
  wordUnder,
} from './word-slide.helpers';
import { useZoomedIn } from './use-zoomed-in';

/** The page still scrolls up and down and pinches; a sideways finger is the slide's. */
const LOOK = 'touch-pan-y touch-pinch-zoom select-none';
/** Zoomed in, the browser moves the page in every direction. */
const ZOOMED_LOOK = 'select-none';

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

function pressOf(e: PointerEvent<HTMLElement>, { page, zoomed, attribute }: SlideHere): Press {
  const at = pointOf(e);
  const word = wordUnder(e.currentTarget, at, attribute);
  const begun = { sliding: false, kept: false, waits: true };
  return { pointer: e.pointerId, page, zoomed, at, word, ...begun };
}

/** What lies under the pointer's way since the last event; null is no word. */
const wordsTo = (
  now: Press,
  e: PointerEvent<HTMLElement>,
  attribute: WordSlideInput['attribute'],
) => pathTo(now.at, pointOf(e)).map((at) => wordUnder(e.currentTarget, at, attribute));

/** Not moved far enough yet to tell a slide from a scroll; then it waits no more. */
function stillWaits(now: Press, e: PointerEvent<HTMLElement>): boolean {
  now.waits = now.waits && wayOf(now.at, pointOf(e)) === 'still';
  return now.waits;
}

/** Up or down first: a finger scrolls the page, and a mouse is pulled off a wrong word. */
const scrolls = (now: Press, e: PointerEvent<HTMLElement>): boolean =>
  now.waits && wayOf(now.at, pointOf(e)) === 'scroll';

const isOver = (now: Press, e: PointerEvent<HTMLElement>, here: SlideHere): boolean =>
  isReleased(e) || now.page !== here.page || now.zoomed !== here.zoomed || scrolls(now, e);

const releaseOf = (now: Press | null, e: PointerEvent<HTMLElement>): Release => ({
  at: pointOf(e),
  time: e.timeStamp,
  slid: now?.pointer === e.pointerId && now.sliding,
});

/** Kept from the slide's start: only a press that does not slide yet can leave the page. */
function keepPointer(now: Press, e: PointerEvent<HTMLElement>): void {
  if (!now.sliding || now.kept) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  now.kept = true;
}

function crossTo(now: Press, e: PointerEvent<HTMLElement>, input: WordSlideInput): void {
  wordsTo(now, e, input.attribute).forEach((word) => reach(now, word, input.slide));
  now.at = pointOf(e);
  keepPointer(now, e);
}

/**
 * Marking by sliding, on a page's wrapper (docs/82 §5): the primary pointer names each word it
 * crosses. It starts at the second word, so a press that stays on one word is still that word's
 * own tap; the words stay buttons, so keyboard and screen reader use does not change. Every press
 * must first go sideways, and the next press anywhere ends it: scrolling, pinching and a press let
 * go beside the page mark nothing. On a page zoomed in a finger moves it, and only a mouse slides.
 */
export function useWordSlide(input: WordSlideInput): WordSlideProps {
  const here = { ...input, zoomed: useZoomedIn() };
  const press = useRef<Press | null>(null);
  const released = useRef<Release | null>(null);
  const finish = () => {
    if (press.current?.sliding) input.end?.();
    press.current = null;
  };
  const letGo = (e: PointerEvent<HTMLElement>) => {
    if (press.current?.pointer === e.pointerId) finish();
  };
  const start = (e: PointerEvent<HTMLElement>) => {
    const last = released.current;
    released.current = null;
    if (isMouse(e) ? isHeldTap(last, e) : here.zoomed) return;
    const now = pressOf(e, here);
    press.current = now;
    onNextPress(e.currentTarget, () => press.current === now && finish());
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const now = press.current;
    if (now?.pointer !== e.pointerId) return;
    if (isOver(now, e, here)) {
      finish();
      return;
    }
    if (!stillWaits(now, e)) crossTo(now, e, input);
  };
  if (!input.on) return {};
  return {
    className: here.zoomed ? ZOOMED_LOOK : LOOK,
    onPointerDown: (e) => {
      if (isPrimaryPress(e)) start(e);
    },
    onPointerMove: move,
    onPointerUp: (e) => {
      released.current = releaseOf(press.current, e);
      letGo(e);
    },
    onPointerCancel: letGo,
    onPointerLeave: letGo,
    onClickCapture: (e) => {
      if (!isSlidesClick(released.current, e)) return;
      released.current = null;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
