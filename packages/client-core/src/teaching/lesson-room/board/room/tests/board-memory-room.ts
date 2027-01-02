import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { decodeBoard, type BoardPacket, type BoardPresence, type BoardTransport } from '..';
import type { Drawer } from '../../model';

// Test-only: the board's room in memory, with LiveKit's presence and a guardian's mute.

interface Member {
  who: Drawer;
  /** The others told of this member; one who is not told yet drops what it says. */
  knownTo: Set<Member>;
  listeners: Set<(packet: BoardPacket) => void>;
  peers: Set<(event: BoardPresence) => void>;
}

interface Sent {
  from: string;
  to?: string[];
  msg: BoardMessage | null;
}

/** A guardian's token has canPublishData false: what it sends never leaves the phone. */
const publishes = (who: Drawer): boolean => who.role !== 'guardian';

const tell = (members: Iterable<Member>, event: BoardPresence): void =>
  [...members].forEach((m) => m.peers.forEach((l) => l(event)));

/**
 * Everyone in one room: a packet reaches the others (or only `to`), never the sender. Those there
 * hear `joined` as the newcomer joins, before it listens (LiveKit ParticipantConnected), or
 * `knownAfter` ms later: LiveKit tells them of a newcomer apart from the data channel. The
 * newcomer itself knows them at once, from the answer to its join.
 */
interface MemoryBoardRoom {
  join: (who: Drawer, knownAfter?: number) => BoardTransport;
  /** The seat is gone for the server: the others hear `left` and it hears nothing more. */
  leave: (identity: string) => void;
  sent: Sent[];
}

export function memoryRoom(): MemoryBoardRoom {
  const members = new Set<Member>();
  const sent: Sent[] = [];
  const join = (who: Drawer, knownAfter = 0): BoardTransport => {
    const me: Member = { who, knownTo: new Set(), listeners: new Set(), peers: new Set() };
    const before = [...members];
    before.forEach((m) => m.knownTo.add(me));
    members.add(me);
    const announce = () => {
      const told = before.filter((m) => members.has(m) && members.has(me));
      told.forEach((m) => me.knownTo.add(m));
      tell(told, { t: 'joined', who });
    };
    if (knownAfter > 0) setTimeout(announce, knownAfter);
    else announce();
    return {
      presence: (listener) => {
        members.forEach((m) => m !== me && listener({ t: 'here', who: m.who }));
        me.peers.add(listener);
        return () => void me.peers.delete(listener);
      },
      send: (bytes, to) => {
        if (!publishes(who)) return;
        sent.push({ from: who.identity, msg: decodeBoard(bytes), ...(to && { to }) });
        const reaches = (m: Member) => members.has(m) && (!to || to.includes(m.who.identity));
        [...me.knownTo]
          .filter(reaches)
          .forEach((m) => m.listeners.forEach((l) => l({ bytes, topic: BOARD_TOPIC, from: who })));
      },
      listen: (listener) => {
        me.listeners.add(listener);
        return () => void me.listeners.delete(listener);
      },
    };
  };
  const leave = (identity: string) => {
    const gone = [...members].filter((m) => m.who.identity === identity);
    gone.forEach((m) => members.delete(m));
    gone.forEach((m) => tell(m.knownTo, { t: 'left', who: m.who }));
  };
  return { join, leave, sent };
}
