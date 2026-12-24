import type { MushafMessage } from '@ab/shared/mushaf';
import {
  answererOf,
  isLeader,
  lacksPage,
  publishesData,
  syncMessages,
  type MushafSender,
} from '../model';
import type { MushafStore } from '../store';
import { repeater, throttled } from './channel-repeats';
import type { Repeats } from './channel-repeats.types';
import type {
  ChannelLink,
  ChannelListener,
  ChannelPort,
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
  /** Starts a round of repeats of the page to everyone this viewer answers then. */
  repeat: () => void;
}

/** This viewer answers `asker` only when it is the one leader the room picks for it. */
const answers = ({ me, room }: Wire, asker: string): boolean =>
  isLeader(me.role) && answererOf([...room.values()], asker) === me.identity;

/** A newcomer gets the page at once and again in the repeats, in case the first is lost. */
function welcome(wire: Wire, identity: string): void {
  wire.push([identity]);
  wire.repeat();
}

const PRESENCE: Readonly<Record<MushafPresence['t'], (wire: Wire, who: MushafSender) => void>> = {
  here: (wire, who) => void wire.room.set(who.identity, who),
  // A guardian's token cannot send a sync-request, so a newcomer gets the page unasked.
  joined: (wire, who) => {
    wire.room.set(who.identity, who);
    if (answers(wire, who.identity)) welcome(wire, who.identity);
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
  wire.repeat();
}

/** Who is in the room now, read again: a join event can be lost around a reconnect. */
function hereNow<M>(port: ChannelPort<M>, me: MushafSender): [string, MushafSender][] {
  const seen: MushafPresence[] = [];
  port.presence((event) => void seen.push(event))();
  return [me, ...seen.map((event) => event.who)].map((who) => [who.identity, who]);
}

/** One repeat: the page again to each participant this viewer answers, if any. */
function resend<M extends { t: string }>(wire: Wire, port: ChannelPort<M>): void {
  wire.room.clear();
  hereNow(port, wire.me).forEach(([identity, who]) => wire.room.set(identity, who));
  const to = [...wire.room.keys()].filter((id) => id !== wire.me.identity && answers(wire, id));
  if (to.length > 0) wire.push(to);
}

function wireOf<M extends { t: string }>(link: ChannelLink<M>): { wire: Wire; repeats: Repeats } {
  const { store, port, snapshot, request } = link;
  const repeats = repeater(() => resend(wire, port));
  const wire: Wire = {
    me: store.me,
    room: new Map([[store.me.identity, store.me]]),
    push: (to) => snapshot().forEach((chunk) => port.send(chunk, to)),
    ask: () => port.send(request),
    forget: (identity) => store.forget(identity),
    repeat: repeats.arm,
  };
  return { wire, repeats };
}

/**
 * Puts a shared page's store on its channel: what arrives goes to the store, what this viewer
 * does goes out, one leader answers each sync-request and each newcomer to that participant
 * only and repeats the page a few times, a viewer who hears a leader on a page it lacks asks
 * for it, a leaver's pointer goes. Returns the disconnect.
 */
export function connectChannel<M extends { t: string }>(link: ChannelLink<M>): () => void {
  const { store, port, request } = link;
  const { wire, repeats } = wireOf(link);
  const asks = throttled(() => wire.ask());
  const wantsPage = (msg: M, from: MushafSender) =>
    publishesData(wire.me.role) && link.lacks(msg, from);
  const hear = (msg: M, from: MushafSender) => {
    if (wantsPage(msg, from)) asks.fire();
    store.receive(msg, from);
  };
  const listener: ChannelListener<M> = (msg, from) =>
    msg.t === request.t && answers(wire, from.identity)
      ? wire.push([from.identity])
      : hear(msg, from);
  const offs = [
    port.presence((event) => PRESENCE[event.t](wire, event.who)),
    port.subscribe(listener),
    store.onSend((msg) => port.send(msg)),
    store.whenReady(() => start(wire)),
    repeats.stop,
    asks.stop,
  ];
  return () => offs.forEach((off) => off());
}

export const connectMushaf = (mushaf: MushafStore, port: MushafRoomPort): (() => void) =>
  connectChannel<MushafMessage>({
    store: mushaf,
    port,
    snapshot: () => syncMessages(mushaf.state.getState()),
    request: { t: 'sync-request' },
    lacks: (msg, from) => lacksPage(mushaf.state.getState(), { msg, from }),
  });
