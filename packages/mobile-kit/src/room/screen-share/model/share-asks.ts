import { canGrantShare, isFamilySide } from '@ab/schedule';
import type { AskInput, AskState, MineAsk } from './share.types';

export const EMPTY_ASKS: AskState = { pending: [], mine: 'idle' };

type Message = Extract<AskInput, { kind: 'message' }>;

const withMine = (state: AskState, mine: MineAsk): AskState =>
  state.mine === mine ? state : { ...state, mine };

const without = (state: AskState, identity: string): AskState => ({
  ...state,
  pending: state.pending.filter((p) => p !== identity),
});

function onRequest(state: AskState, { from }: Message): AskState {
  const fresh = isFamilySide(from.role) && !state.pending.includes(from.identity);
  return fresh ? { ...state, pending: [...state.pending, from.identity] } : state;
}

/** Only a grantor's deny counts; it clears the ask everywhere and tells the one who asked. */
function onDeny(state: AskState, { msg, from, me }: Message): AskState {
  if (msg.t !== 'deny' || !canGrantShare(from.role, 'guest')) return state;
  const cleared = without(state, msg.who);
  return msg.who === me && state.mine === 'pending' ? withMine(cleared, 'denied') : cleared;
}

const ON_MESSAGE = { request: onRequest, deny: onDeny } as const;

function onMessage(state: AskState, input: Message): AskState {
  if (input.msg.what !== 'screen') return state;
  return ON_MESSAGE[input.msg.t](state, input);
}

const STEP: Readonly<Record<AskInput['kind'], (s: AskState, i: AskInput) => AskState>> = {
  message: (s, i) => (i.kind === 'message' ? onMessage(s, i) : s),
  asked: (s) => withMine(s, 'pending'),
  granted: (s) => withMine(s, 'idle'),
  dismissed: (s) => (s.mine === 'denied' ? withMine(s, 'idle') : s),
  settled: (s, i) => (i.kind === 'settled' ? without(s, i.identity) : s),
  reset: () => EMPTY_ASKS,
};

/** Per session, nothing stored: the screen requests of the room's `share-request` topic. */
export const shareAsks = (state: AskState, input: AskInput): AskState =>
  STEP[input.kind](state, input);
