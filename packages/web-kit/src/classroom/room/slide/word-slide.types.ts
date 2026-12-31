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

/** One press of the primary pointer, from its down to its up. */
export interface Press {
  pointer: number;
  page: number;
  at: SlidePoint;
  /** The last word reached. */
  word: string | null;
  sliding: boolean;
  /** The pointer is captured by the page. */
  kept: boolean;
}
