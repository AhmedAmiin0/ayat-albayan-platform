import type { MushafMessage } from '@ab/shared';
import { isLeader, syncMessages, type MushafSender } from '../model';
import type { MushafStore } from '../store';
import type { MushafListener, MushafRoomPort } from './mushaf-room.port';

const asksForPage = (msg: MushafMessage): boolean => msg.t === 'sync-request';

function leaderListener(mushaf: MushafStore, port: MushafRoomPort): MushafListener {
  const answer = (to: MushafSender) =>
    syncMessages(mushaf.state.getState()).forEach((chunk) => port.send(chunk, [to.identity]));
  return (msg, from) => (asksForPage(msg) ? answer(from) : mushaf.receive(msg, from));
}

/**
 * Puts the store on the room: what arrives goes to the store, what this viewer does goes out,
 * a leader answers a late joiner's sync-request to that joiner only, and on connecting this
 * viewer asks once itself. Returns the disconnect.
 */
export function connectMushaf(mushaf: MushafStore, port: MushafRoomPort): () => void {
  const listener: MushafListener = isLeader(mushaf.me.role)
    ? leaderListener(mushaf, port)
    : (msg, from) => mushaf.receive(msg, from);
  const offIn = port.subscribe(listener);
  const offOut = mushaf.onSend((msg) => port.send(msg));
  port.send({ t: 'sync-request' });
  return () => {
    offIn();
    offOut();
  };
}
