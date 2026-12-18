import type { BandColor } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';
import type { PageBox, PagePoint } from '../../model';
import type { BookTool } from './book-pen.schemas';

export interface BookPenState {
  tool: BookTool;
  /** The highlighter's colour. */
  color: BandColor;
  /** The note ring whose one-line field is open. */
  noteFor: string | null;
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
}
