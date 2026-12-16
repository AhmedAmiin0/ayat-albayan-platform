import { MUSHAF_TOPIC } from '@ab/shared';
import type { MushafSender } from '../model';
import { mushafRoomOver } from './mushaf-room-over';
import type { MemoryMushafRoom, MemoryRoomStats, MushafPacket } from './mushaf-room.port';

type Listener = (packet: MushafPacket) => void;

interface Member {
  who: MushafSender;
  listeners: Set<Listener>;
}

const SYNC_PREFIX = '{"t":"sync"';

const reaches = (member: Member, packet: { from: MushafSender; to?: string[] | undefined }) =>
  member.who.identity !== packet.from.identity &&
  (packet.to?.includes(member.who.identity) ?? true);

/**
 * A room of several participants in one process, delivering synchronously and in order like a
 * reliable LiveKit channel; a sender never hears its own packets.
 */
export function createMemoryMushafRoom(): MemoryMushafRoom {
  const members: Member[] = [];
  const stats: MemoryRoomStats = { packets: 0, maxBytes: 0, maxLiveBytes: 0 };
  const decoder = new TextDecoder();

  const count = (bytes: Uint8Array) => {
    const live = !decoder.decode(bytes).startsWith(SYNC_PREFIX);
    stats.packets += 1;
    stats.maxBytes = Math.max(stats.maxBytes, bytes.length);
    stats.maxLiveBytes = live ? Math.max(stats.maxLiveBytes, bytes.length) : stats.maxLiveBytes;
  };

  const route = (packet: MushafPacket, to?: string[]) =>
    members
      .filter((m) => reaches(m, { from: packet.from, to }))
      .forEach((m) => m.listeners.forEach((listener) => listener(packet)));

  const join = (who: MushafSender) => {
    const member: Member = { who, listeners: new Set() };
    members.push(member);
    return mushafRoomOver({
      send: (bytes, to) => {
        count(bytes);
        route({ bytes, topic: MUSHAF_TOPIC, from: who }, to);
      },
      listen: (listener) => {
        member.listeners.add(listener);
        return () => void member.listeners.delete(listener);
      },
    });
  };

  return { join, inject: (packet) => route(packet), stats: () => ({ ...stats }) };
}
