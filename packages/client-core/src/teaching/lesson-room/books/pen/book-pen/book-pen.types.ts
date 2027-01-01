import type { BandColor, WordLocator } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { PageBox, PagePoint } from '../../model';
import type { BookTool } from './book-pen.schemas';

export interface BookPenState {
  tool: BookTool;
  /** The highlighter's colour. */
  color: BandColor;
  /** The note ring whose one-line field is open. */
  noteFor: string | null;
  /** A typed book: a tap on a word picks one of its letters first. */
  letters: boolean;
  /** The word whose letter choice is open. */
  letterFor: WordLocator | null;
}

/** What a tap on the page image does for one viewer, by the tool picked. */
export interface BookPen {
  readonly state: StoreApi<BookPenState>;
  pick(tool: BookTool): void;
  pickColor(color: BandColor): void;
  /** A tap in CSS pixels on the rendered image of `box`'s size. */
  tap(px: PagePoint, box: PageBox): void;
  /** A drag from `start` to `end` in CSS pixels: the highlighter draws a band, no other tool. */
  drag(start: PagePoint, end: PagePoint, box: PageBox): void;
  closeNote(): void;
  /** A typed book: a tap on a word (docs/74 Phase 2). */
  tapWord(at: WordLocator): void;
  /** A word crossed by a slide: set once, never doubled or switched off (docs/82 §5). */
  slideWord(at: WordLocator): void;
  /** The slide is over: the note tool opens the last word's note. */
  slideEnd(): void;
  setLetters(on: boolean): void;
  /** Marks letter `l` of the word whose letter choice is open, with the picked kind. */
  pickLetter(l: number): void;
  closeLetter(): void;
}
