import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared';
import { decodeMushaf, encodeMushaf } from './mushaf-codec';
import type {
  MushafListener,
  MushafPacket,
  MushafRoomPort,
  MushafTransport,
} from './mushaf-room.port';

const onTopic = (packet: MushafPacket): boolean => packet.topic === MUSHAF_TOPIC;

function deliver(packet: MushafPacket, listener: MushafListener): void {
  const msg = onTopic(packet) ? decodeMushaf(packet.bytes) : null;
  if (msg) listener(msg, packet.from);
}

/** The room port over a bytes transport: the one codec every platform adapter shares. */
export function mushafRoomOver(transport: MushafTransport): MushafRoomPort {
  return {
    send: (msg: MushafMessage, to?: string[]) => {
      const bytes = encodeMushaf(msg);
      if (bytes) transport.send(bytes, to);
    },
    subscribe: (listener) => transport.listen((packet) => deliver(packet, listener)),
  };
}
