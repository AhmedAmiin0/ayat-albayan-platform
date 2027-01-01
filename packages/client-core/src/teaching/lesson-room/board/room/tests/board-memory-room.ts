import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { decodeBoard, type BoardPacket, type BoardPresence, type BoardTransport } from '..';
import type { Drawer } from '../../model';

// Test-only: the board's room in memory, with LiveKit's presence and a guardian's mute.

interface Member {
  who: Drawer;
  listeners: Set<(packet: BoardPacket) => void>;
  peers: Set<(event: BoardPresence) => void>;
}

/** A guardian's token has canPublishData false: what it sends never leaves the phone. */
const publishes = (who: Drawer): boolean => who.role !== 'guardian';

/**
 * Everyone in one room: a packet reaches the others (or only `to`), never the sender. The others
 * hear `joined` as the newcomer joins, before it listens (LiveKit ParticipantConnected).
 */
interface MemoryBoardRoom {
  join: (who: Drawer) => BoardTransport;
  sent: { from: string; to?: string[]; msg: BoardMessage | null }[];
}

export function memoryRoom(): MemoryBoardRoom {
  const members: Member[] = [];
  const sent: { from: string; to?: string[]; msg: BoardMessage | null }[] = [];
  const join = (who: Drawer): BoardTransport => {
    const me: Member = { who, listeners: new Set(), peers: new Set() };
    members.forEach((m) => m.peers.forEach((l) => l({ t: 'joined', who })));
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
        const reaches = (m: Member) => m !== me && (!to || to.includes(m.who.identity));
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
