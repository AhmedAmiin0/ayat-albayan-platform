import { DisconnectReason, RoomEvent, Track, type Participant, type Room } from 'livekit-client';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { stopRevokedShare } from '@ab/web-kit/classroom/share/stop-revoked';
import type { RoomHub } from './room-hub.types';

const REFRESH: readonly RoomEvent[] = [
  RoomEvent.TrackSubscribed,
  RoomEvent.TrackUnsubscribed,
  RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ParticipantNameChanged,
  RoomEvent.AudioPlaybackStatusChanged,
  RoomEvent.RecordingStatusChanged,
  RoomEvent.ParticipantMetadataChanged,
  // A staff grant or stop (UpdateParticipant) changes who may share the screen.
  RoomEvent.ParticipantPermissionsChanged,
];

/** Kicked, opened elsewhere and ended for everyone get their own screens; else plain left. */
const CLOSING: Partial<Record<DisconnectReason, RoomStatus>> = {
  [DisconnectReason.DUPLICATE_IDENTITY]: 'duplicate',
  [DisconnectReason.PARTICIPANT_REMOVED]: 'removed',
  [DisconnectReason.ROOM_DELETED]: 'closed',
  [DisconnectReason.ROOM_CLOSED]: 'closed',
};
export const closingStatus = (reason: DisconnectReason | undefined): RoomStatus =>
  (reason === undefined ? undefined : CLOSING[reason]) ?? 'ended';

const trackKey = (track: Track, p: Participant) =>
  `${p.identity}:${track.sid ?? track.mediaStreamTrack.id}`;

/** Remote audio plays from attached elements, kept per track until it is unsubscribed. */
function playRemoteAudio(room: Room): void {
  const audio = new Map<string, HTMLMediaElement[]>();
  room
    .on(RoomEvent.TrackSubscribed, (track, _pub, p) => {
      if (track.kind === Track.Kind.Audio) audio.set(trackKey(track, p), [track.attach()]);
    })
    .on(RoomEvent.TrackUnsubscribed, (track, _pub, p) => {
      track.detach().forEach((el) => el.remove());
      audio.delete(trackKey(track, p));
    });
}

/** Every room event that changes what the screen shows goes to the hub. */
export function watchRoom(room: Room, hub: RoomHub): void {
  REFRESH.forEach((ev) => room.on(ev, hub.emit));
  playRemoteAudio(room);
  room
    .on(RoomEvent.ActiveSpeakersChanged, (list) => {
      hub.setSpeaking(new Set(list.map((s) => s.identity)));
    })
    .on(RoomEvent.ParticipantPermissionsChanged, () => stopRevokedShare(room.localParticipant))
    .on(RoomEvent.Reconnecting, () => hub.setStatus('reconnecting'))
    .on(RoomEvent.Reconnected, () => hub.setStatus('connected'))
    // The same token opened elsewhere: stay out, rejoining would kick that window back.
    .on(RoomEvent.Disconnected, (reason) => hub.setStatus(closingStatus(reason)));
}
