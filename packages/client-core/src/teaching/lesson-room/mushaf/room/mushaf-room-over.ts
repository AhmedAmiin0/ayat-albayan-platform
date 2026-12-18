import type { MushafMessage } from '@ab/shared/mushaf';
import type { MushafSender } from '../model';
import { MUSHAF_CODEC } from './mushaf-codec';
import type {
  ChannelCodec,
  ChannelListener,
  ChannelPort,
  MushafPacket,
  MushafRoomPort,
  MushafTransport,
} from './mushaf-room.port';

/** A whole page's sync fits many times over; anything older is dropped. */
const HELD_MAX = 256;

interface Heard<M> {
  msg: M;
  from: MushafSender;
}

/**
 * Listens from the moment the port exists and holds what arrives until the first subscriber:
 * a leader pushes the page as soon as this viewer connects, before the page store subscribes,
 * and a guardian cannot ask for it again.
 */
function heldUntilHeard<M>(transport: MushafTransport, codec: ChannelCodec<M>) {
  const listeners = new Set<ChannelListener<M>>();
  let held: Heard<M>[] | null = [];
  const tell = (heard: Heard<M>) => listeners.forEach((l) => l(heard.msg, heard.from));
  const hear = (heard: Heard<M>) =>
    held ? (held = [...held, heard].slice(-HELD_MAX)) : tell(heard);
  const heardOf = (packet: MushafPacket): Heard<M> | null => {
    const msg = packet.topic === codec.topic ? codec.decode(packet.bytes) : null;
    return msg === null ? null : { msg, from: packet.from };
  };
  transport.listen((packet) => {
    const heard = heardOf(packet);
    if (heard) hear(heard);
  });
  return (listener: ChannelListener<M>) => {
    listeners.add(listener);
    const waiting = held ?? [];
    held = null;
    waiting.forEach((h) => listener(h.msg, h.from));
    return () => void listeners.delete(listener);
  };
}

/** A topic's port over a bytes transport: the one codec path every platform adapter shares. */
export function channelOver<M>(transport: MushafTransport, codec: ChannelCodec<M>): ChannelPort<M> {
  return {
    send: (msg: M, to?: string[]) => {
      const bytes = codec.encode(msg);
      if (bytes) transport.send(bytes, to);
    },
    subscribe: heldUntilHeard(transport, codec),
    presence: (listener) => transport.presence(listener),
  };
}

/** The shared mushaf page's port over a bytes transport. */
export const mushafRoomOver = (transport: MushafTransport): MushafRoomPort =>
  channelOver<MushafMessage>(transport, MUSHAF_CODEC);
