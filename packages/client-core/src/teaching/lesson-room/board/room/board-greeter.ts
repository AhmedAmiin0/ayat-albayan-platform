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
  const welcome = (identity: string) => {
    if (holds()) syncMessages(board()).forEach((msg) => send(msg, [identity]));
  };
  const forget = (identity: string) => {
    due.get(identity)?.stop();
    due.delete(identity);
  };
  const seen = (who: Drawer) => {
    if (canManageBoard(who.role)) staff.add(who.identity);
  };
  const PRESENCE: Readonly<Record<BoardPresence['t'], (who: Drawer) => void>> = {
    here: seen,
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
      forget(identity);
    },
  };
  return {
    hear: (event) => PRESENCE[event.t](event.who),
    stop: () => [...due.keys()].forEach(forget),
  };
}
