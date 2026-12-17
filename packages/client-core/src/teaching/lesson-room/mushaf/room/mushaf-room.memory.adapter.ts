import type { JoinRole } from '@ab/schedule';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { MushafSender } from '../model';
import { decodeMushaf } from './mushaf-codec';
import { mushafRoomOver } from './mushaf-room-over';
import type {
  MemoryMushafRoom,
  MemoryRoomStats,
  MemorySent,
  MushafPacket,
  MushafPresence,
  PresenceListener,
} from './mushaf-room.port';

type Listener = (packet: MushafPacket) => void;

interface Member {
  who: MushafSender;
  listeners: Set<Listener>;
  watchers: Set<PresenceListener>;
}

const SYNC_PREFIX = '{"t":"sync"';

/** A guardian's token may not publish data (docs/73), so LiveKit never carries their packets. */
const SILENT: ReadonlySet<JoinRole | null> = new Set<JoinRole | null>(['guardian']);
const mayPublish = (who: MushafSender): boolean => !SILENT.has(who.role);

const reaches = (member: Member, packet: { from: MushafSender; to?: string[] | undefined }) =>
  member.who.identity !== packet.from.identity &&
  (packet.to?.includes(member.who.identity) ?? true);

function recorder() {
  const stats: MemoryRoomStats = { packets: 0, maxBytes: 0, maxLiveBytes: 0 };
  const log: MemorySent[] = [];
  const decoder = new TextDecoder();
  const count = (bytes: Uint8Array, at: { from: string; to?: string[] | undefined }) => {
    const live = !decoder.decode(bytes).startsWith(SYNC_PREFIX);
    stats.packets += 1;
    stats.maxBytes = Math.max(stats.maxBytes, bytes.length);
    stats.maxLiveBytes = live ? Math.max(stats.maxLiveBytes, bytes.length) : stats.maxLiveBytes;
    log.push({ from: at.from, ...(at.to && { to: at.to }), msg: decodeMushaf(bytes) });
  };
  return { count, stats: () => ({ ...stats }), sent: () => [...log] };
}

function presenceOf(members: Member[]) {
  const tell = (event: MushafPresence, skip: string) =>
    members
      .filter((m) => m.who.identity !== skip)
      .forEach((m) => m.watchers.forEach((watch) => watch(event)));
  const watch = (member: Member, listener: PresenceListener) => {
    members
      .filter((m) => m !== member)
      .forEach((m) => listener({ t: 'here', who: m.who }));
    member.watchers.add(listener);
    return () => void member.watchers.delete(listener);
  };
  return { tell, watch };
}

/**
 * A room of several participants in one process, delivering synchronously and in order like a
 * reliable LiveKit channel; a sender never hears its own packets.
 */
export function createMemoryMushafRoom(): MemoryMushafRoom {
  const members: Member[] = [];
  const record = recorder();
  const presence = presenceOf(members);

  const route = (packet: MushafPacket, to?: string[]) =>
    members
      .filter((m) => reaches(m, { from: packet.from, to }))
      .forEach((m) => m.listeners.forEach((listener) => listener(packet)));

  const send = (who: MushafSender) => (bytes: Uint8Array, to?: string[]) => {
    if (!mayPublish(who)) return;
    record.count(bytes, { from: who.identity, to });
    route({ bytes, topic: MUSHAF_TOPIC, from: who }, to);
  };

  const join = (who: MushafSender) => {
    const member: Member = { who, listeners: new Set(), watchers: new Set() };
    members.push(member);
    const port = mushafRoomOver({
      send: send(who),
      listen: (listener) => {
        member.listeners.add(listener);
        return () => void member.listeners.delete(listener);
      },
      presence: (listener) => presence.watch(member, listener),
    });
    // The others hear of the join once the newcomer is connected and listening, as on LiveKit.
    presence.tell({ t: 'joined', who }, who.identity);
    return port;
  };

  const leave = (identity: string) => {
    const at = members.findIndex((m) => m.who.identity === identity);
    const [gone] = at < 0 ? [] : members.splice(at, 1);
    if (gone) presence.tell({ t: 'left', who: gone.who }, identity);
  };

  return { join, leave, inject: (packet) => route(packet), stats: record.stats, sent: record.sent };
}
