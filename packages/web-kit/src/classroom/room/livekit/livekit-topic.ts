import type { MushafTransport } from '@ab/client-core/mushaf';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export type DataRoom = Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;

/**
 * One reliable LiveKit data topic as a bytes transport. The sender of each packet is the
 * LiveKit participant with the role from its token metadata, never the payload.
 */
export function livekitTopic(room: DataRoom, topic: string): MushafTransport {
  return {
    send: (bytes, to) => room.sendData(bytes, { topic, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
    presence: (listener) => {
      room.participants().forEach((who) => listener({ t: 'here', who }));
      return room.onPresence(listener);
    },
  };
}
