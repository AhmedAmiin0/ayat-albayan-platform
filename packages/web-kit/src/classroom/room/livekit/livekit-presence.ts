import { roleOfMeta } from '@ab/schedule';
import { RoomEvent, type Room } from 'livekit-client';
import type { RoomPresence, RoomSender } from '@ab/web-kit/classroom/room/components/room-types';

interface Remote {
  identity: string;
  metadata?: string | undefined;
}

const senderOf = (p: Remote): RoomSender => ({
  identity: p.identity,
  role: roleOfMeta(p.metadata),
});

/** The other participants in the room now, with the role from their token. */
export const presentIn = (room: Room): RoomSender[] =>
  [...room.remoteParticipants.values()].map(senderOf);

/** Each participant who connects or disconnects after now; returns the unsubscribe. */
export function listenPresence(room: Room, listener: (e: RoomPresence) => void): () => void {
  const joined = (p: Remote) => listener({ t: 'joined', who: senderOf(p) });
  const left = (p: Remote) => listener({ t: 'left', who: senderOf(p) });
  room.on(RoomEvent.ParticipantConnected, joined);
  room.on(RoomEvent.ParticipantDisconnected, left);
  return () => {
    room.off(RoomEvent.ParticipantConnected, joined);
    room.off(RoomEvent.ParticipantDisconnected, left);
  };
}
