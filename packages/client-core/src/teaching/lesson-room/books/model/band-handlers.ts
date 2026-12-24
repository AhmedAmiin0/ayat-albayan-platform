import type { BookMessageOf } from '@ab/shared';
import { without } from '../../mushaf';
import { isImageBook } from './book-state';
import type { BookBand, BookState } from './book.types';

type Hl = BookMessageOf<'hl'>;

const BAND_FIELDS = ['p', 'x', 'y', 'w', 'h', 'c'] as const;

const sameBand = (had: BookBand | undefined, msg: Hl): boolean =>
  had !== undefined && BAND_FIELDS.every((f) => had[f] === msg[f]);

/** A band goes on the open book; none is open, nothing to draw it on. */
export function hl(state: BookState, msg: Hl): BookState {
  const { book } = state;
  if (!isImageBook(book) || sameBand(state.bands[msg.id], msg)) return state;
  const { p, x, y, w, h, c } = msg;
  const band: BookBand = { b: book.id, v: book.version, p, x, y, w, h, c };
  return { ...state, bands: { ...state.bands, [msg.id]: band } };
}

export function unhl(state: BookState, msg: BookMessageOf<'unhl'>): BookState {
  const bands = without(state.bands, msg.id);
  return bands === state.bands ? state : { ...state, bands };
}
