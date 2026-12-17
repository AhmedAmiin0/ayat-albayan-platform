import type { MushafMessageOf, MushafMessageType } from '@ab/shared/mushaf';
import { follow, goto, mark, open, perm, point, shade, unmark } from './mushaf-handlers';
import { mayApply } from './mushaf-permissions';
import { mergeSync } from './mushaf-sync';
import type { MushafInput, MushafSender, MushafState } from './mushaf.types';

type Handlers = {
  [T in MushafMessageType]: (
    state: MushafState,
    msg: MushafMessageOf<T>,
    from: MushafSender,
  ) => MushafState;
};

const HANDLERS: Handlers = {
  open,
  goto,
  follow,
  perm,
  mark,
  unmark,
  shade,
  point,
  sync: mergeSync,
  'sync-request': (state) => state,
};

function apply<T extends MushafMessageType>(
  state: MushafState,
  msg: MushafMessageOf<T> & { t: T },
  from: MushafSender,
): MushafState {
  const handler: Handlers[T] = HANDLERS[msg.t];
  return handler(state, msg, from);
}

/**
 * The page after one message. Every receiver checks the sender's token role first; a message
 * that changes nothing returns the very same state, so no selector fires.
 */
export function reduce(state: MushafState, { msg, from }: MushafInput): MushafState {
  if (!mayApply(msg.t, from.role, state)) return state;
  return apply(state, msg, from);
}
