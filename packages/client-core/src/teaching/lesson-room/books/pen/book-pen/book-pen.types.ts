import type { StoreApi } from 'zustand/vanilla';
import type { PageBox, PagePoint } from '../../model';
import type { BookTool } from './book-pen.schemas';

export interface BookPenState {
  tool: BookTool;
  /** The note ring whose one-line field is open. */
  noteFor: string | null;
}

/** What a tap on the page image does for one viewer, by the tool picked. */
export interface BookPen {
  readonly state: StoreApi<BookPenState>;
  pick(tool: BookTool): void;
  /** A tap in CSS pixels on the rendered image of `box`'s size. */
  tap(px: PagePoint, box: PageBox): void;
  closeNote(): void;
}
