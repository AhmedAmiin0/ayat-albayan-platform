import type { BoardMessage } from '@ab/shared/board';
import { repeater } from '../../mushaf/room/channel-repeats';
import type { Repeats } from '../../mushaf/room/channel-repeats.types';
import {
  canManageBoard,
  shouldAnswerSync,
  syncMessages,
  type BoardState,
  type Drawer,
} from '../model';
import type { BoardGreeter, BoardPresence } from './board-room.port';
import { earlyBoard } from './early-board';

interface GreeterPorts {
  me: Drawer;
  /** The board as this seat holds it now. */
  board: () => BoardState;
  send: (msg: BoardMessage, to: string[]) => void;
}

const firstOf = (ids: Iterable<string>): string => [...ids].sort()[0] ?? '';

/**
 * A guardian's token cannot send a sync-request, so the holder sends a newcomer the board unasked,
 * now and in the repeats (what is sent before the newcomer listens is lost). The holder is one
 * staff seat: the first staff identity in the room, so a teacher and an admin never both send.
 */
export function boardGreeter({ me, board, send }: GreeterPorts): BoardGreeter {
  const staff = new Set<string>([me.identity]);
  const due = new Map<string, Repeats>();
  const holds = (): boolean =>
    canManageBoard(me.role) && shouldAnswerSync(board(), me.role) && firstOf(staff) === me.identity;
  const show = (identity: string) => syncMessages(board()).forEach((msg) => send(msg, [identity]));
  const early = earlyBoard({ me, show });
  const welcome = (identity: string) => {
    if (holds()) show(identity);
  };
  const forget = (identity: string) => {
    due.get(identity)?.stop();
    due.delete(identity);
  };
  const seen = (who: Drawer) => {
    if (canManageBoard(who.role)) staff.add(who.identity);
  };
  const PRESENCE: Readonly<Record<BoardPresence['t'], (who: Drawer) => void>> = {
    here: (who) => {
      seen(who);
      early.here(who.identity);
    },
    joined: (who) => {
      seen(who);
      forget(who.identity);
      const repeats = repeater(() => welcome(who.identity));
      due.set(who.identity, repeats);
      welcome(who.identity);
      repeats.arm();
    },
    left: ({ identity }) => {
      staff.delete(identity);
      early.left(identity);
      forget(identity);
    },
  };
  return {
    hear: (event) => PRESENCE[event.t](event.who),
    said: early.said,
    stop: () => {
      early.stop();
      [...due.keys()].forEach(forget);
    },
  };
}
