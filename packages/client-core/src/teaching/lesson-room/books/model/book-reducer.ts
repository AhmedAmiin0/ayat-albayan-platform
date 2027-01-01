import type { BookMessageOf, BookMessageType } from '@ab/shared';
import { hl, unhl } from './band-handlers';
import { close, goto, mark, open, perm, point, unmark } from './book-handlers';
import { mayApplyBook } from './book-permissions';
import { mergeBookSync } from './book-sync';
import { wmark } from './word-handlers';
import type { BookInput, BookSender, BookState } from './book.types';

type Handlers = {
  [T in BookMessageType]: (state: BookState, msg: BookMessageOf<T>, from: BookSender) => BookState;
};

const HANDLERS: Handlers = {
  open,
  close,
  goto,
  perm,
  mark,
  unmark,
  wmark,
  point,
  hl,
  unhl,
  sync: mergeBookSync,
  'sync-request': (state) => state,
};

function apply<T extends BookMessageType>(
  state: BookState,
  msg: BookMessageOf<T> & { t: T },
  from: BookSender,
): BookState {
  const handler: Handlers[T] = HANDLERS[msg.t];
  return handler(state, msg, from);
}

/**
 * The book page after one message. Every receiver checks the sender's token role first; a
 * message that changes nothing returns the very same state, so no selector fires.
 */
export function reduceBook(state: BookState, { msg, from }: BookInput): BookState {
  if (!mayApplyBook(msg.t, from.role, state)) return state;
  return apply(state, msg, from);
}
