import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import type { MushafSender } from '../model';
import { decodeMushaf, encodeMushaf } from './mushaf-codec';
import type {
  MushafListener,
  MushafPacket,
  MushafRoomPort,
  MushafTransport,
} from './mushaf-room.port';

/** A whole page's sync fits many times over; anything older is dropped. */
const HELD_MAX = 256;

interface Heard {
  msg: MushafMessage;
  from: MushafSender;
}

const onTopic = (packet: MushafPacket): boolean => packet.topic === MUSHAF_TOPIC;

const heardOf = (packet: MushafPacket): Heard | null => {
  const msg = onTopic(packet) ? decodeMushaf(packet.bytes) : null;
  return msg && { msg, from: packet.from };
};

/**
 * Listens from the moment the port exists and holds what arrives until the first subscriber:
 * a leader pushes the page as soon as this viewer connects, before the page store subscribes,
 * and a guardian cannot ask for it again.
 */
function heldUntilHeard(transport: MushafTransport) {
  const listeners = new Set<MushafListener>();
  let held: Heard[] | null = [];
  const tell = (heard: Heard) => listeners.forEach((l) => l(heard.msg, heard.from));
  const hear = (heard: Heard) => (held ? (held = [...held, heard].slice(-HELD_MAX)) : tell(heard));
  transport.listen((packet) => {
    const heard = heardOf(packet);
    if (heard) hear(heard);
  });
  return (listener: MushafListener) => {
    listeners.add(listener);
    const waiting = held ?? [];
    held = null;
    waiting.forEach((h) => listener(h.msg, h.from));
    return () => void listeners.delete(listener);
  };
}

/** The room port over a bytes transport: the one codec every platform adapter shares. */
export function mushafRoomOver(transport: MushafTransport): MushafRoomPort {
  return {
    send: (msg: MushafMessage, to?: string[]) => {
      const bytes = encodeMushaf(msg);
      if (bytes) transport.send(bytes, to);
    },
    subscribe: heldUntilHeard(transport),
    presence: (listener) => transport.presence(listener),
  };
}
