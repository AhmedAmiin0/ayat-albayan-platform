import type { BoardMessage, BoardMessageType } from '@ab/shared/board';
import { repeater } from '../../mushaf/room/channel-repeats';
import {
  canManageBoard,
  strokeMessages,
  type BoardState,
  type Drawer,
  type MessageOf,
} from '../model';
import type { EarlyBoard } from './board-room.port';

/** Others usually know a newcomer within a second; the later ones are for a slow connection. */
const AGAIN_AFTER_MS: readonly number[] = [1000, 3000, 5000, 7500, 10_000];

type Still<T extends BoardMessageType> = (msg: MessageOf<T>, now: BoardState) => boolean;
type StillTable = { [T in BoardMessageType]: Still<T> | null };

/**
 * Does a board show what was said? Only what this seat's board still shows is said again: what
 * another has changed since then stays as they left it. A `clear` never is, for it would wipe what
 * others have drawn since.
 */
const STILL: StillTable = {
  open: (msg, now) => now.open === msg.open,
  perm: (msg, now) => now.studentsCanDraw === msg.studentsCanDraw,
  allow: (msg, now) => now.allowed.includes(msg.who) === msg.allow,
  undo: (msg, now) => !now.strokes.some((stroke) => stroke.id === msg.id),
  clear: null,
  draw: null,
  strokes: null,
  sync: null,
  'sync-request': null,
};

const stillOf = <T extends BoardMessageType>(t: T): Still<T> | null => STILL[t];

const shows = (board: BoardState, msg: BoardMessage): boolean =>
  stillOf(msg.t)?.(msg, board) ?? false;

interface EarlyPorts {
  me: Drawer;
  /** The board as this seat holds it now, all it drew sent. */
  board: () => BoardState;
  send: (msg: BoardMessage, to: string[]) => void;
}

/**
 * LiveKit tells the others of a newcomer apart from the data channel, and they drop what comes
 * from someone they do not know yet. So a staff seat says again, to those who were here first, what
 * it did right after joining: opened or closed the board, gave the pen, drew, undid. Nothing else,
 * since the rest of its board can be an old copy after a reconnect. Another staff seat may have
 * missed all that as it greets this one, so its copy does not undo it. A `clear` that was dropped
 * has to be pressed again.
 */
export function earlyBoard({ me, board, send }: EarlyPorts): EarlyBoard {
  const here = new Set<string>();
  const said: BoardMessage[] = [];
  const drawn = new Set<string>();
  const again = (): BoardMessage[] => {
    const now = board();
    const own = now.strokes.filter((stroke) => drawn.has(stroke.id));
    return [...said.filter((msg) => shows(now, msg)), ...strokeMessages(own)];
  };
  const repeats = repeater(() => {
    const to = [...here];
    if (to.length > 0) again().forEach((msg) => send(msg, to));
  }, AGAIN_AFTER_MS);
  if (canManageBoard(me.role)) repeats.arm();
  return {
    here: (identity) => void here.add(identity),
    left: (identity) => void here.delete(identity),
    // What goes `to` somebody was said before: counted once more, it would double each time.
    said: (msg, to) => {
      if (msg.t === 'draw') drawn.add(msg.stroke.id);
      if (!to && stillOf(msg.t)) said.push(msg);
    },
    undoneBy: (msg) => {
      if (msg.t !== 'sync') return [];
      const now = board();
      return said.filter((mine) => shows(now, mine) && !shows(msg, mine));
    },
    stop: repeats.stop,
  };
}
