import type { MushafMessage } from '@ab/shared/mushaf';
import { answererOf, isLeader, syncMessages, type MushafSender } from '../model';
import type { MushafStore } from '../store';
import type {
  ChannelLink,
  ChannelListener,
  MushafPresence,
  MushafRoomPort,
} from './mushaf-room.port';

interface Wire {
  me: MushafSender;
  room: Map<string, MushafSender>;
  /** The whole page in chunks, the first replacing what the receiver had; to all by default. */
  push: (to?: string[]) => void;
  ask: () => void;
  forget: (identity: string) => void;
}

/** This viewer answers `asker` only when it is the one leader the room picks for it. */
const answers = ({ me, room }: Wire, asker: string): boolean =>
  isLeader(me.role) && answererOf([...room.values()], asker) === me.identity;

const PRESENCE: Readonly<Record<MushafPresence['t'], (wire: Wire, who: MushafSender) => void>> = {
  here: (wire, who) => void wire.room.set(who.identity, who),
  // A guardian's token cannot send a sync-request, so a newcomer gets the page unasked.
  joined: (wire, who) => {
    wire.room.set(who.identity, who);
    if (answers(wire, who.identity)) wire.push([who.identity]);
  },
  left: (wire, who) => {
    wire.room.delete(who.identity);
    wire.forget(who.identity);
  },
};

const hasOtherLeader = ({ me, room }: Wire): boolean =>
  answererOf([...room.values()], me.identity) !== null;

/**
 * On connecting: a leader alone in the room holds the truth (its saved page) and pushes it to
 * everyone, so students drop marks the leader erased while away; anyone else asks.
 */
function start(wire: Wire): void {
  const alone = isLeader(wire.me.role) && !hasOtherLeader(wire);
  if (alone) wire.push();
  else wire.ask();
}

function wireOf<M extends { t: string }>({ store, port, snapshot, request }: ChannelLink<M>): Wire {
  return {
    me: store.me,
    room: new Map([[store.me.identity, store.me]]),
    push: (to) => snapshot().forEach((chunk) => port.send(chunk, to)),
    ask: () => port.send(request),
    forget: (identity) => store.forget(identity),
  };
}

/**
 * Puts a shared page's store on its channel: what arrives goes to the store, what this viewer
 * does goes out, one leader answers each sync-request and each newcomer to that participant
 * only, a leaver's pointer goes. Returns the disconnect.
 */
export function connectChannel<M extends { t: string }>(link: ChannelLink<M>): () => void {
  const { store, port, request } = link;
  const wire = wireOf(link);
  const listener: ChannelListener<M> = (msg, from) =>
    msg.t === request.t && answers(wire, from.identity)
      ? wire.push([from.identity])
      : store.receive(msg, from);
  const offPresence = port.presence((event) => PRESENCE[event.t](wire, event.who));
  const offIn = port.subscribe(listener);
  const offOut = store.onSend((msg) => port.send(msg));
  const offReady = store.whenReady(() => start(wire));
  return () => {
    offReady();
    offPresence();
    offIn();
    offOut();
  };
}

export const connectMushaf = (mushaf: MushafStore, port: MushafRoomPort): (() => void) =>
  connectChannel<MushafMessage>({
    store: mushaf,
    port,
    snapshot: () => syncMessages(mushaf.state.getState()),
    request: { t: 'sync-request' },
  });
