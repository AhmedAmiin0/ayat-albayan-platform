import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { repeater } from '../../mushaf/room/channel-repeats';
import type { Repeats } from '../../mushaf/room/channel-repeats.types';
import { canManageBoard, shouldAnswerSync, syncMessages, type Drawer } from '../model';
import type { BoardStore } from '../store';
import { decodeBoard, encodeBoard } from './board-codec';
import type { BoardPacket, BoardPresence, BoardTransport } from './board-room.port';

const messageOf = (packet: BoardPacket): BoardMessage | null =>
  packet.topic === BOARD_TOPIC ? decodeBoard(packet.bytes) : null;

/** A late joiner asked: whoever holds the board answers, to the asker only. */
function answer(board: BoardStore, asker: Drawer): void {
  const state = board.view.getState().board;
  if (shouldAnswerSync(state, board.me.role)) {
    syncMessages(state).forEach((msg) => board.send(msg, [asker.identity]));
  }
}

/** The staff seat holding the board: a family seat relays only its own strokes. */
const holds = (board: BoardStore): boolean =>
  canManageBoard(board.me.role) && shouldAnswerSync(board.view.getState().board, board.me.role);

function welcome(board: BoardStore, identity: string): void {
  if (!holds(board)) return;
  syncMessages(board.view.getState().board).forEach((msg) => board.send(msg, [identity]));
}

/**
 * A guardian's token cannot send a sync-request, so the holder sends a newcomer the board unasked,
 * now and in the repeats (what is sent before the newcomer listens is lost).
 */
function greeter(board: BoardStore) {
  const due = new Map<string, Repeats>();
  const forget = (identity: string) => {
    due.get(identity)?.stop();
    due.delete(identity);
  };
  const PRESENCE: Readonly<Record<BoardPresence['t'], (who: Drawer) => void>> = {
    here: () => undefined,
    joined: ({ identity }) => {
      forget(identity);
      const repeats = repeater(() => welcome(board, identity));
      due.set(identity, repeats);
      welcome(board, identity);
      repeats.arm();
    },
    left: ({ identity }) => forget(identity),
  };
  return {
    hear: (event: BoardPresence) => PRESENCE[event.t](event.who),
    stop: () => [...due.keys()].forEach(forget),
  };
}

const HEARD = {
  ask: (board: BoardStore, packet: BoardPacket) => answer(board, packet.from),
  apply: (board: BoardStore, packet: BoardPacket, msg: BoardMessage) =>
    board.receive({ msg, from: packet.from }),
};

function hear(board: BoardStore, packet: BoardPacket): void {
  const msg = messageOf(packet);
  if (!msg) return;
  if (msg.t === 'sync-request') HEARD.ask(board, packet);
  else HEARD.apply(board, packet, msg);
}

/**
 * Puts the board on the room's data channel (topic `board`, the web's wire format): what
 * arrives goes to the store, what this viewer does goes out, on connecting it asks once for the
 * board so far, and the holder sends it to each newcomer. Returns the disconnect.
 */
export function connectBoard(board: BoardStore, transport: BoardTransport): () => void {
  const greet = greeter(board);
  const offs = [
    board.onSend((msg, to) => transport.send(encodeBoard(msg), to)),
    transport.listen((packet) => hear(board, packet)),
    transport.presence(greet.hear),
    greet.stop,
  ];
  board.send({ t: 'sync-request' });
  return () => offs.forEach((off) => off());
}
