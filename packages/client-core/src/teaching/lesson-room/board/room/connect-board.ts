import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { shouldAnswerSync, syncMessages, type Drawer } from '../model';
import type { BoardStore } from '../store';
import { decodeBoard, encodeBoard } from './board-codec';
import { boardGreeter } from './board-greeter';
import type { BoardPacket, BoardTransport } from './board-room.port';

const messageOf = (packet: BoardPacket): BoardMessage | null =>
  packet.topic === BOARD_TOPIC ? decodeBoard(packet.bytes) : null;

const holds = (board: BoardStore): boolean =>
  shouldAnswerSync(board.view.getState().board, board.me.role);

const give = (board: BoardStore, identity: string): void =>
  syncMessages(board.view.getState().board).forEach((msg) => board.send(msg, [identity]));

/** A late joiner asked: whoever holds the board answers, to the asker only. */
function answer(board: BoardStore, asker: Drawer): void {
  if (holds(board)) give(board, asker.identity);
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
    holds: () => holds(board),
    give: (identity) => give(board, identity),
  });
  const offs = [
    board.onSend((msg, to) => transport.send(encodeBoard(msg), to)),
    transport.listen((packet) => hear(board, packet)),
    transport.presence(greet.hear),
    greet.stop,
  ];
  board.send({ t: 'sync-request' });
  return () => offs.forEach((off) => off());
}
