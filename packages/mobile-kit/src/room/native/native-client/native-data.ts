import { roleOfMeta } from '@ab/schedule';
import type { Room } from 'livekit-client';
import type { RoomData, RoomSender } from '../../model/room-data.types';
import type { LiveKitNative } from '../livekit-native';

interface Peer {
  identity: string;
  metadata?: string | undefined;
}

const senderOf = (p: Peer): RoomSender => ({ identity: p.identity, role: roleOfMeta(p.metadata) });

/** A publish the token may not make, or one before the connection, is dropped without a throw. */
function quietly(publish: () => Promise<void>): void {
  try {
    void publish().catch(() => undefined);
  } catch {
    // Same as a rejected publish: nothing was sent.
  }
}

/** The data channel of the livekit-client Room and its participants (the web's livekit-data.ts). */
export function nativeData({ lk }: Pick<LiveKitNative, 'lk'>, room: Room): RoomData {
  const E = lk.RoomEvent;
  return {
    sendData: (bytes, options) =>
      quietly(() =>
        room.localParticipant.publishData(new Uint8Array(bytes), {
          reliable: true,
          topic: options.topic,
          ...(options.to && { destinationIdentities: options.to }),
        }),
      ),
    onData: (listener) => {
      // (payload, participant, kind, topic): the kind and topic arrive as the rest.
      const handler = (payload: Uint8Array, participant?: Peer, ...rest: [unknown?, string?]) => {
        if (participant) listener({ bytes: payload, topic: rest[1], from: senderOf(participant) });
      };
      room.on(E.DataReceived, handler);
      return () => void room.off(E.DataReceived, handler);
    },
    participants: () => [...room.remoteParticipants.values()].map(senderOf),
    onPeers: (listener) => {
      const joined = (p: Peer) => listener({ t: 'joined', who: senderOf(p) });
      const left = (p: Peer) => listener({ t: 'left', who: senderOf(p) });
      room.on(E.ParticipantConnected, joined).on(E.ParticipantDisconnected, left);
      return () =>
        void room.off(E.ParticipantConnected, joined).off(E.ParticipantDisconnected, left);
    },
  };
}
