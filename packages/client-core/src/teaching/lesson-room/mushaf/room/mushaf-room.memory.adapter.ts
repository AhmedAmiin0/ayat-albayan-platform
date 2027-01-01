import type { MushafMessage } from '@ab/shared/mushaf';
import { publishesData, type MushafSender } from '../model';
import { MUSHAF_CODEC } from './mushaf-codec';
import { channelOver } from './mushaf-room-over';
import type {
  ChannelCodec,
  MemoryMushafRoom,
  MemoryRoom,
  MemoryJoin,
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
  /** Everything this member sends is dropped without an error (a channel still reconnecting). */
  lost: boolean;
}

const SYNC_PREFIX = '{"t":"sync"';

const mayPublish = (who: MushafSender): boolean => publishesData(who.role);

const reaches = (member: Member, packet: { from: MushafSender; to?: string[] | undefined }) =>
  member.who.identity !== packet.from.identity &&
  (packet.to?.includes(member.who.identity) ?? true);

function recorder<M>(codec: ChannelCodec<M>) {
  const stats: MemoryRoomStats = { packets: 0, maxBytes: 0, maxLiveBytes: 0 };
  const log: MemorySent<M>[] = [];
  const decoder = new TextDecoder();
  const count = (bytes: Uint8Array, at: { from: string; to?: string[] | undefined }) => {
    const live = !decoder.decode(bytes).startsWith(SYNC_PREFIX);
    stats.packets += 1;
    stats.maxBytes = Math.max(stats.maxBytes, bytes.length);
    stats.maxLiveBytes = live ? Math.max(stats.maxLiveBytes, bytes.length) : stats.maxLiveBytes;
    log.push({ from: at.from, ...(at.to && { to: at.to }), msg: codec.decode(bytes) });
  };
  return { count, stats: () => ({ ...stats }), sent: () => [...log] };
}

function presenceOf(members: Member[]) {
  const tell = (event: MushafPresence, skip: string) =>
    members
      .filter((m) => m.who.identity !== skip)
      .forEach((m) => m.watchers.forEach((watch) => watch(event)));
  const watch = (member: Member, listener: PresenceListener) => {
    members.filter((m) => m !== member).forEach((m) => listener({ t: 'here', who: m.who }));
    member.watchers.add(listener);
    return () => void member.watchers.delete(listener);
  };
  return { tell, watch };
}

/**
 * A room of several participants in one process on one topic, delivering synchronously and in
 * order like a reliable LiveKit channel; a sender never hears its own packets.
 */
export function createMemoryRoom<M>(codec: ChannelCodec<M>): MemoryRoom<M> {
  const members: Member[] = [];
  const record = recorder(codec);
  const presence = presenceOf(members);

  const route = (packet: MushafPacket, to?: string[]) =>
    members
      .filter((m) => reaches(m, { from: packet.from, to }))
      .forEach((m) => m.listeners.forEach((listener) => listener(packet)));

  const send = (member: Member) => (bytes: Uint8Array, to?: string[]) => {
    const { who } = member;
    if (!mayPublish(who)) return;
    record.count(bytes, { from: who.identity, to });
    if (!member.lost) route({ bytes, topic: codec.topic, from: who }, to);
  };

  const join = (who: MushafSender, options: MemoryJoin<M> = {}) => {
    const lostForMs = options.lostForMs ?? 0;
    const member: Member = { who, listeners: new Set(), watchers: new Set(), lost: lostForMs > 0 };
    members.push(member);
    setTimeout(() => void (member.lost = false), lostForMs);
    const listen = (listener: Listener) => {
      member.listeners.add(listener);
      return () => void member.listeners.delete(listener);
    };
    const watch = (listener: PresenceListener) => presence.watch(member, listener);
    const transport = { send: send(member), listen, presence: watch };
    const port = options.over?.(transport) ?? channelOver(transport, codec);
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

/** The memory room on the mushaf topic. */
export const createMemoryMushafRoom = (): MemoryMushafRoom =>
  createMemoryRoom<MushafMessage>(MUSHAF_CODEC);
