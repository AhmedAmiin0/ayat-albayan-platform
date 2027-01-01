import type { MouseEvent, PointerEvent } from 'react';

export interface WordSlideInput {
  /** This viewer may mark now; off: no slide, and the page keeps its own touch behaviour. */
  on: boolean;
  /** The page on screen: a page turned in the middle ends the slide. */
  page: number;
  /** The words' own data attribute that names each one. */
  attribute: 'data-key' | 'data-at';
  /** Each crossed word, the first one too once a second is reached. */
  slide: (word: string) => void;
  end?: () => void;
}

/** The input with what the screen says now. */
export interface SlideHere extends WordSlideInput {
  /** The page is pinched larger: a finger moves it, and only a mouse slides. */
  zoomed: boolean;
}

/** What the page wrapper spreads. */
export interface WordSlideProps {
  className?: string;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLElement>) => void;
  onClickCapture?: (e: MouseEvent<HTMLElement>) => void;
}

export interface SlidePoint {
  x: number;
  y: number;
}

/** Where a finger or stylus has gone from its press: not far yet, sideways, or up or down. */
export type FingerWay = 'still' | 'sideways' | 'scroll';

/** One press of the primary pointer, from its down to its up. */
export interface Press {
  pointer: number;
  page: number;
  /** As it was at the down: a zoom that changes meanwhile ends the press. */
  zoomed: boolean;
  at: SlidePoint;
  /** The last word reached. */
  word: string | null;
  sliding: boolean;
  /** The pointer is captured by the page. */
  kept: boolean;
  /** A finger or stylus that may still be scrolling: nothing is marked before it goes sideways. */
  waits: boolean;
}
