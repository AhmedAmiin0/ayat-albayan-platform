import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { decodeBoard, type BoardPacket, type BoardPresence, type BoardTransport } from '..';
import type { Drawer } from '../../model';

// Test-only: the board's room in memory, with LiveKit's presence and a guardian's mute.

interface Member {
  who: Drawer;
  /** The others were told of this member; until then they drop what it says. */
  known: boolean;
  listeners: Set<(packet: BoardPacket) => void>;
  peers: Set<(event: BoardPresence) => void>;
}

/** A guardian's token has canPublishData false: what it sends never leaves the phone. */
const publishes = (who: Drawer): boolean => who.role !== 'guardian';

/**
 * Everyone in one room: a packet reaches the others (or only `to`), never the sender. The others
 * hear `joined` as the newcomer joins, before it listens (LiveKit ParticipantConnected), or
 * `knownAfter` ms later: LiveKit tells them of a newcomer apart from the data channel.
 */
interface MemoryBoardRoom {
  join: (who: Drawer, knownAfter?: number) => BoardTransport;
  sent: { from: string; to?: string[]; msg: BoardMessage | null }[];
}

export function memoryRoom(): MemoryBoardRoom {
  const members: Member[] = [];
  const sent: { from: string; to?: string[]; msg: BoardMessage | null }[] = [];
  const join = (who: Drawer, knownAfter = 0): BoardTransport => {
    const me: Member = { who, known: false, listeners: new Set(), peers: new Set() };
    const before = [...members];
    const tell = () => {
      me.known = true;
      before.forEach((m) => m.peers.forEach((l) => l({ t: 'joined', who })));
    };
    if (knownAfter > 0) setTimeout(tell, knownAfter);
    else tell();
    members.push(me);
    return {
      presence: (listener) => {
        members.filter((m) => m !== me).forEach((m) => listener({ t: 'here', who: m.who }));
        me.peers.add(listener);
        return () => void me.peers.delete(listener);
      },
      send: (bytes, to) => {
        if (!publishes(who)) return;
        sent.push({ from: who.identity, msg: decodeBoard(bytes), ...(to && { to }) });
        const reaches = (m: Member) => me.known && m !== me && (!to || to.includes(m.who.identity));
        members
          .filter(reaches)
          .forEach((m) => m.listeners.forEach((l) => l({ bytes, topic: BOARD_TOPIC, from: who })));
      },
      listen: (listener) => {
        me.listeners.add(listener);
        return () => void me.listeners.delete(listener);
      },
    };
  };
  return { join, sent };
}
