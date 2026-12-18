import { VIDEO_TOPIC, type VideoMessage } from '@ab/shared/video';
import { heldUntilHeard } from '../../room-topic';
import type { VideoSender } from '../model';
import { decodeVideo, encodeVideo } from './video-codec';
import type { VideoPacket, VideoRoomPort, VideoTransport } from './video-room.port';

const heardOf = (packet: VideoPacket): { msg: VideoMessage; from: VideoSender } | null => {
  const msg = packet.topic === VIDEO_TOPIC ? decodeVideo(packet.bytes) : null;
  return msg && { msg, from: packet.from };
};

/** The video port over a bytes transport: the one codec every platform adapter shares. */
export function videoRoomOver(transport: VideoTransport): VideoRoomPort {
  return {
    send: (msg, to) => {
      const bytes = encodeVideo(msg);
      if (bytes) transport.send(bytes, to);
    },
    subscribe: heldUntilHeard(transport, heardOf),
    presence: (listener) => transport.presence(listener),
  };
}
