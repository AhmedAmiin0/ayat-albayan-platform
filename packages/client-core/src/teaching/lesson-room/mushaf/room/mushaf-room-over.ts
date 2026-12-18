import { MUSHAF_TOPIC, type MushafMessage } from '@ab/shared/mushaf';
import type { MushafSender } from '../model';
import { heldUntilHeard } from '../../room-topic';
import { decodeMushaf, encodeMushaf } from './mushaf-codec';
import type { MushafPacket, MushafRoomPort, MushafTransport } from './mushaf-room.port';

const onTopic = (packet: MushafPacket): boolean => packet.topic === MUSHAF_TOPIC;

const heardOf = (packet: MushafPacket): { msg: MushafMessage; from: MushafSender } | null => {
  const msg = onTopic(packet) ? decodeMushaf(packet.bytes) : null;
  return msg && { msg, from: packet.from };
};

/** The room port over a bytes transport: the one codec every platform adapter shares. */
export function mushafRoomOver(transport: MushafTransport): MushafRoomPort {
  return {
    send: (msg: MushafMessage, to?: string[]) => {
      const bytes = encodeMushaf(msg);
      if (bytes) transport.send(bytes, to);
    },
    subscribe: heldUntilHeard(transport, heardOf),
    presence: (listener) => transport.presence(listener),
  };
}
