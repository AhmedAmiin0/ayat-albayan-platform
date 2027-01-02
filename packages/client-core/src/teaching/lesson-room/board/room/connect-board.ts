import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { shouldAnswerSync, syncMessages, type BoardState, type Drawer } from '../model';
import type { BoardStore } from '../store';
import { decodeBoard, encodeBoard } from './board-codec';
import { boardGreeter } from './board-greeter';
import type { BoardGreeter, BoardPacket, BoardTransport } from './board-room.port';

const messageOf = (packet: BoardPacket): BoardMessage | null =>
  packet.topic === BOARD_TOPIC ? decodeBoard(packet.bytes) : null;

/** The board to send as a copy: points of a line still waiting to go out would arrive twice. */
function sentBoard(board: BoardStore): BoardState {
  board.pen.flush();
  return board.view.getState().board;
}

/** A late joiner asked: whoever holds the board answers, to the asker only. */
function answer(board: BoardStore, asker: Drawer): void {
  const state = sentBoard(board);
  if (shouldAnswerSync(state, board.me.role)) {
    syncMessages(state).forEach((msg) => board.send(msg, [asker.identity]));
  }
}

interface Seat {
  board: BoardStore;
  greet: BoardGreeter;
}

const HEARD = {
  ask: ({ board }: Seat, packet: BoardPacket) => answer(board, packet.from),
  apply: ({ board, greet }: Seat, packet: BoardPacket, msg: BoardMessage) => {
    const mine = greet.undoneBy(msg);
    board.receive({ msg, from: packet.from });
    mine.forEach((own) => board.receive({ msg: own, from: board.me }));
  },
};

function hear(seat: Seat, packet: BoardPacket): void {
  const msg = messageOf(packet);
  if (!msg) return;
  if (msg.t === 'sync-request') HEARD.ask(seat, packet);
  else HEARD.apply(seat, packet, msg);
}

/**
 * Puts the board on the room's data channel (topic `board`, the web's wire format): what
 * arrives goes to the store, what this viewer does goes out, on connecting it asks once for the
 * board so far, and the holder sends it to each newcomer. Returns the disconnect.
 */
export function connectBoard(board: BoardStore, transport: BoardTransport): () => void {
  const greet = boardGreeter({
    me: board.me,
    board: () => sentBoard(board),
    send: (msg, to) => board.send(msg, to),
  });
  const offs = [
    board.onSend((msg, to) => {
      transport.send(encodeBoard(msg), to);
      greet.said(msg, to);
    }),
    transport.listen((packet) => hear({ board, greet }, packet)),
    transport.presence(greet.hear),
    greet.stop,
  ];
  board.send({ t: 'sync-request' });
  return () => offs.forEach((off) => off());
}
