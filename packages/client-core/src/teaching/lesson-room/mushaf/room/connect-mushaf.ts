import type { MushafMessage } from '@ab/shared/mushaf';
import { answererOf, isLeader, syncMessages, type MushafSender } from '../model';
import type { MushafStore } from '../store';
import type { MushafListener, MushafPresence, MushafRoomPort } from './mushaf-room.port';

const asksForPage = (msg: MushafMessage): boolean => msg.t === 'sync-request';

interface Wire {
  mushaf: MushafStore;
  port: MushafRoomPort;
  room: Map<string, MushafSender>;
}

/** This viewer answers `asker` only when it is the one leader the room picks for it. */
const answers = ({ mushaf, room }: Wire, asker: string): boolean =>
  isLeader(mushaf.me.role) && answererOf([...room.values()], asker) === mushaf.me.identity;

/** The whole page in chunks, the first replacing what the receiver had; to everyone by default. */
const pushPage = ({ mushaf, port }: Wire, to?: string[]) =>
  syncMessages(mushaf.state.getState()).forEach((chunk) => port.send(chunk, to));

const PRESENCE: Readonly<Record<MushafPresence['t'], (wire: Wire, who: MushafSender) => void>> = {
  here: (wire, who) => void wire.room.set(who.identity, who),
  // A guardian's token cannot send a sync-request, so a newcomer gets the page unasked.
  joined: (wire, who) => {
    wire.room.set(who.identity, who);
    if (answers(wire, who.identity)) pushPage(wire, [who.identity]);
  },
  left: (wire, who) => {
    wire.room.delete(who.identity);
    wire.mushaf.forget(who.identity);
  },
};

const hasOtherLeader = ({ mushaf, room }: Wire): boolean =>
  answererOf([...room.values()], mushaf.me.identity) !== null;

/**
 * On connecting: a leader alone in the room holds the truth (its saved page) and pushes it to
 * everyone, so students drop marks the leader erased while away; anyone else asks.
 */
function start(wire: Wire): void {
  const alone = isLeader(wire.mushaf.me.role) && !hasOtherLeader(wire);
  if (alone) pushPage(wire);
  else wire.port.send({ t: 'sync-request' });
}

/**
 * Puts the store on the room: what arrives goes to the store, what this viewer does goes out,
 * one leader answers each sync-request and each newcomer to that participant only, a leaver's
 * pointer goes. Returns the disconnect.
 */
export function connectMushaf(mushaf: MushafStore, port: MushafRoomPort): () => void {
  const wire: Wire = { mushaf, port, room: new Map([[mushaf.me.identity, mushaf.me]]) };
  const listener: MushafListener = (msg, from) =>
    asksForPage(msg) && answers(wire, from.identity)
      ? pushPage(wire, [from.identity])
      : mushaf.receive(msg, from);
  const offPresence = port.presence((event) => PRESENCE[event.t](wire, event.who));
  const offIn = port.subscribe(listener);
  const offOut = mushaf.onSend((msg) => port.send(msg));
  const offReady = mushaf.whenReady(() => start(wire));
  return () => {
    offReady();
    offPresence();
    offIn();
    offOut();
  };
}
