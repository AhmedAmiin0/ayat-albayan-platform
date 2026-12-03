import type { JoinRole } from '@ab/shared';
import type { BoardMessage } from '@ab/web-kit/classroom/board/model/messages';
import {
  canAllowStudents,
  canDraw,
  canManageBoard,
  type BoardState,
  type Stroke,
} from '@ab/web-kit/classroom/board/model/model';

/**
 * A message and who sent it (the local person for their own actions). Roles come from the token.
 */
export interface BoardInput {
  msg: BoardMessage;
  from: { identity: string; role: JoinRole | null };
}

function draw(state: BoardState, stroke: Stroke): BoardState {
  const i = state.strokes.findIndex((s) => s.id === stroke.id);
  if (i < 0) return { ...state, strokes: [...state.strokes, stroke] };
  const old = state.strokes[i];
  if (old?.by !== stroke.by) return state;
  const strokes = [...state.strokes];
  strokes[i] = { ...old, pts: [...old.pts, ...stroke.pts] };
  return { ...state, strokes };
}

/** Union by id; a longer copy of a stroke wins (it saw more of the drawing). Idempotent. */
function merge(state: BoardState, incoming: readonly Stroke[]): BoardState {
  const byId = new Map(state.strokes.map((s) => [s.id, s]));
  for (const s of incoming) {
    const had = byId.get(s.id);
    if (!had || had.pts.length < s.pts.length) byId.set(s.id, s);
  }
  return { ...state, strokes: [...byId.values()] };
}

function undo(state: BoardState, own: { id: string; by: string }): BoardState {
  const strokes = state.strokes.filter((s) => !(s.id === own.id && s.by === own.by));
  return strokes.length === state.strokes.length ? state : { ...state, strokes };
}

type Kind = BoardMessage['t'];
type MessageOf = { [K in Kind]: Extract<BoardMessage, { t: K }> };
interface InputOf<K extends Kind> {
  msg: MessageOf[K];
  from: BoardInput['from'];
}
type Handlers = { [K in Kind]: (state: BoardState, input: InputOf<K>) => BoardState };

/**
 * Strokes only from someone who may draw (the staff, an allowed guest), as a 'draw' is: a guest
 * without the grant could otherwise paint the board through a sync answer. A guest relays only
 * its own strokes (none signed with another's identity); the staff relay the whole board. Flags
 * only from the staff.
 */
function sync(state: BoardState, { msg, from }: InputOf<'sync'>): BoardState {
  if (!canDraw(from, state)) return state;
  const staff = canManageBoard(from.role);
  const strokes = staff ? msg.strokes : msg.strokes.filter((s) => s.by === from.identity);
  const merged = merge(state, strokes);
  if (!staff) return merged;
  return { ...merged, studentsCanDraw: msg.studentsCanDraw, open: msg.open, allowed: msg.allowed };
}

/** Allow adds one guest to the drawers, stop removes them (staff only). */
function allowOne(state: BoardState, { who, allow }: { who: string; allow: boolean }): BoardState {
  const others = state.allowed.filter((x) => x !== who);
  return { ...state, allowed: allow ? [...others, who] : others };
}

const ownStroke = (state: BoardState, { msg, from }: InputOf<'draw'>) =>
  msg.stroke.by === from.identity && canDraw(from, state);

/** Permissions are checked on receive too, not only when sending. */
const HANDLERS: Handlers = {
  draw: (state, input) => (ownStroke(state, input) ? draw(state, input.msg.stroke) : state),
  undo: (state, { msg, from }) => undo(state, { id: msg.id, by: from.identity }),
  clear: (state, { from }) => (canManageBoard(from.role) ? { ...state, strokes: [] } : state),
  perm: (state, { msg, from }) =>
    canAllowStudents(from.role) ? { ...state, studentsCanDraw: msg.studentsCanDraw } : state,
  open: (state, { msg, from }) =>
    canManageBoard(from.role) ? { ...state, open: msg.open } : state,
  allow: (state, { msg, from }) => (canManageBoard(from.role) ? allowOne(state, msg) : state),
  sync,
  'sync-request': (state) => state,
};

function handle<K extends Kind>(state: BoardState, kind: K, input: InputOf<K>): BoardState {
  return HANDLERS[kind](state, input);
}

export function boardReducer(state: BoardState, input: BoardInput): BoardState {
  return handle(state, input.msg.t, input);
}

/**
 * Answer a late joiner's sync-request? Anyone holding strokes; the staff also for the flags alone.
 */
export function shouldAnswerSync(state: BoardState, role: JoinRole | null): boolean {
  return (
    state.strokes.length > 0 ||
    (canManageBoard(role) && (state.open || state.studentsCanDraw || state.allowed.length > 0))
  );
}
