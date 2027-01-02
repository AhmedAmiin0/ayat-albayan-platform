import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { shouldAnswerSync, syncMessages, type Drawer } from '../model';
import type { BoardStore } from '../store';
import { decodeBoard, encodeBoard } from './board-codec';
import { boardGreeter } from './board-greeter';
import type { BoardPacket, BoardTransport } from './board-room.port';

const messageOf = (packet: BoardPacket): BoardMessage | null =>
  packet.topic === BOARD_TOPIC ? decodeBoard(packet.bytes) : null;

/** A late joiner asked: whoever holds the board answers, to the asker only. */
function answer(board: BoardStore, asker: Drawer): void {
  const state = board.view.getState().board;
  if (shouldAnswerSync(state, board.me.role)) {
    syncMessages(state).forEach((msg) => board.send(msg, [asker.identity]));
  }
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
  const greet = boardGreeter({
    me: board.me,
    board: () => board.view.getState().board,
    send: (msg, to) => board.send(msg, to),
  });
  const offs = [
    board.onSend((msg, to) => {
      transport.send(encodeBoard(msg), to);
      greet.said(msg, to);
    }),
    transport.listen((packet) => hear(board, packet)),
    transport.presence(greet.hear),
    greet.stop,
  ];
  board.send({ t: 'sync-request' });
  return () => offs.forEach((off) => off());
}
