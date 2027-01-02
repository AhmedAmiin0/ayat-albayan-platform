import type { BoardMessageType, Stroke } from '@ab/shared/board';
import { canAllowStudents, canDraw, canManageBoard } from './board-permissions';
import type { BoardInput, BoardState, Drawer, MessageOf } from './board.types';

type Handler<T extends BoardMessageType> = (
  state: BoardState,
  input: { msg: MessageOf<T>; from: Drawer },
) => BoardState;
type Handlers = { [T in BoardMessageType]: Handler<T> };

function appendTo(state: BoardState, stroke: Stroke): BoardState {
  const i = state.strokes.findIndex((s) => s.id === stroke.id);
  const old = state.strokes[i];
  if (!old) return { ...state, strokes: [...state.strokes, stroke] };
  if (old.by !== stroke.by) return state;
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

const ownSigned = (stroke: Stroke, from: Drawer): boolean => stroke.by === from.identity;

/**
 * A sync answer carries strokes like a draw: only from someone who may draw, and a family seat
 * relays only strokes signed with its own identity; the staff relay the whole board. The flags
 * come from the staff only.
 */
const sync: Handler<'sync'> = (state, { msg, from }) => {
  if (!canDraw(from, state)) return state;
  const staff = canManageBoard(from.role);
  const merged = merge(state, staff ? msg.strokes : msg.strokes.filter((s) => ownSigned(s, from)));
  if (!staff) return merged;
  return { ...merged, studentsCanDraw: msg.studentsCanDraw, open: msg.open, allowed: msg.allowed };
};

/** `own` in its author's order: a stroke lost here goes before the next of them that is here. */
const inOrder = (here: Stroke[], own: readonly Stroke[]): Stroke[] =>
  own.reduceRight<Stroke[]>((all, stroke, i) => {
    const at = (id?: string): number => all.findIndex((s) => s.id === id);
    if (at(stroke.id) >= 0) return all;
    const next = at(own[i + 1]?.id);
    const place = next < 0 ? all.length : next;
    return [...all.slice(0, place), stroke, ...all.slice(place)];
  }, here);

/** The sender's own strokes whole, for one who lost them or their first points; no flags. */
const strokes: Handler<'strokes'> = (state, { msg, from }) => {
  if (!canDraw(from, state)) return state;
  const own = msg.strokes.filter((s) => ownSigned(s, from));
  return merge({ ...state, strokes: inOrder(state.strokes, own) }, own);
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
  clear: staffOnly((state) => ({ ...state, strokes: [] })),
  perm: (state, { msg, from }) =>
    canAllowStudents(from.role) ? { ...state, studentsCanDraw: msg.studentsCanDraw } : state,
  open: staffOnly((state, { msg }) => ({ ...state, open: msg.open })),
  allow: staffOnly(allowOne),
  sync,
  strokes,
  'sync-request': (state) => state,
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
