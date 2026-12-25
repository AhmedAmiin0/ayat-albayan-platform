import type { BoardMessage, BoardMessageType, Stroke } from '@ab/shared/board';
import { canAllowStudents, canDraw, canManageBoard } from './board-permissions';
import type { BoardInput, BoardState, Drawer } from './board.types';

type MessageOf<T extends BoardMessageType> = Extract<BoardMessage, { t: T }>;
type Handler<T extends BoardMessageType> = (
  state: BoardState,
  input: { msg: MessageOf<T>; from: Drawer },
) => BoardState;
type Handlers = { [T in BoardMessageType]: Handler<T> };

function appendTo(known: BoardState, stroke: Stroke): BoardState {
  // Still being drawn: no longer an old stroke whose end this viewer may have missed.
  const state = { ...known, doubted: known.doubted.filter((id) => id !== stroke.id) };
  const i = state.strokes.findIndex((s) => s.id === stroke.id);
  const old = state.strokes[i];
  if (!old) return { ...state, strokes: [...state.strokes, stroke] };
  if (old.by !== stroke.by) return known;
  const grown = { ...old, pts: [...old.pts, ...stroke.pts] };
  return { ...state, strokes: state.strokes.map((s, at) => (at === i ? grown : s)) };
}

/** Union by id; a longer copy of a stroke wins (it saw more of the drawing). Idempotent. */
function merge(state: BoardState, incoming: readonly Stroke[]): BoardState {
  const byId = new Map(state.strokes.map((s) => [s.id, s]));
  const longer = (s: Stroke): boolean => (byId.get(s.id)?.pts.length ?? -1) < s.pts.length;
  incoming.filter(longer).forEach((s) => byId.set(s.id, s));
  return { ...state, strokes: [...byId.values()] };
}

/** The staff's answer decides on what was here before the question. */
const settled = (state: BoardState): BoardState => ({
  ...state,
  strokes: state.strokes.filter((s) => !state.doubted.includes(s.id)),
  doubted: [],
  whole: true,
});

const ownSigned = (stroke: Stroke, from: Drawer): boolean => stroke.by === from.identity;

/**
 * A sync answer carries strokes like a draw: only from someone who may draw, and a family seat
 * relays only strokes signed with its own identity; the staff relay the whole board. The flags
 * come from the staff only.
 */
const sync: Handler<'sync'> = (state, { msg, from }) => {
  if (!canDraw(from, state)) return state;
  if (!canManageBoard(from.role)) {
    return merge(
      state,
      msg.strokes.filter((s) => ownSigned(s, from)),
    );
  }
  const merged = merge(msg.partial ? state : settled(state), msg.strokes);
  return { ...merged, studentsCanDraw: msg.studentsCanDraw, open: msg.open, allowed: msg.allowed };
};

const allowOne: Handler<'allow'> = (state, { msg }) => {
  const others = state.allowed.filter((x) => x !== msg.who);
  return { ...state, allowed: msg.allow ? [...others, msg.who] : others };
};

const undo: Handler<'undo'> = (state, { msg, from }) => {
  const strokes = state.strokes.filter((s) => !(s.id === msg.id && s.by === from.identity));
  return strokes.length === state.strokes.length ? state : { ...state, strokes };
};

const staffOnly =
  <T extends BoardMessageType>(apply: Handler<T>): Handler<T> =>
  (state, input) =>
    canManageBoard(input.from.role) ? apply(state, input) : state;

const HANDLERS: Handlers = {
  draw: (state, { msg, from }) =>
    ownSigned(msg.stroke, from) && canDraw(from, state) ? appendTo(state, msg.stroke) : state,
  undo,
  clear: staffOnly((state) => ({ ...state, strokes: [], whole: true })),
  perm: (state, { msg, from }) =>
    canAllowStudents(from.role) ? { ...state, studentsCanDraw: msg.studentsCanDraw } : state,
  open: staffOnly((state, { msg }) => ({ ...state, open: msg.open })),
  allow: staffOnly(allowOne),
  sync,
  // Applied by the viewer who asks, to their own board: a request changes no one else's.
  'sync-request': (state) =>
    state.strokes.length === 0 ? state : { ...state, doubted: state.strokes.map((s) => s.id) },
};

const handlerOf = <T extends BoardMessageType>(t: T): Handler<T> => HANDLERS[t];

/** Every receiver checks the sender's token role, and so does the sender before its own apply. */
export const boardReducer = (state: BoardState, { msg, from }: BoardInput): BoardState =>
  handlerOf(msg.t)(state, { msg, from });

const hasFlags = (state: BoardState): boolean =>
  state.open || state.studentsCanDraw || state.allowed.length > 0;

/** Answer a late joiner? Anyone holding strokes; the staff also for the flags alone. */
export const shouldAnswerSync = (state: BoardState, role: Drawer['role']): boolean =>
  state.strokes.length > 0 || (canManageBoard(role) && hasFlags(state));
