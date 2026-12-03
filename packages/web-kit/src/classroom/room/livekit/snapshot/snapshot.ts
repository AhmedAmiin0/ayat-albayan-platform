import { roleOfMeta } from '@ab/schedule';
import type { RoomSnapshot, RoomStatus, TileView } from '@ab/web-kit/classroom/room/components/room-types';

// Structural slices of livekit-client's Room / Participant, so this file is pure and testable.
export interface PublicationLike {
  source: string;
  isMuted: boolean;
  trackName?: string | undefined;
  track?: { sid?: string | undefined; mediaStreamTrack: { id: string } } | undefined;
}

/** livekit-client's ParticipantPermission: `canPublishSources` empty = every source. */
export interface PermissionLike {
  canPublish: boolean;
  canPublishSources: readonly number[];
}

export interface ParticipantLike {
  identity: string;
  name?: string | undefined;
  metadata?: string | undefined;
  isLocal: boolean;
  isSpeaking: boolean;
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  isScreenShareEnabled: boolean;
  trackPublications: Map<string, PublicationLike>;
  permissions?: PermissionLike | undefined;
}

export interface RoomLike {
  localParticipant: ParticipantLike;
  remoteParticipants: Map<string, ParticipantLike>;
  canPlaybackAudio: boolean;
  isRecording?: boolean | undefined;
}

/** The track name the whiteboard is published under (Track.Source.ScreenShare). */
export const BOARD_TRACK_NAME = 'board';

const revOf = (pub: PublicationLike | undefined): string =>
  pub?.track ? (pub.track.sid ?? pub.track.mediaStreamTrack.id) : '';

export function pubOf(p: ParticipantLike, source: string): PublicationLike | undefined {
  return [...p.trackPublications.values()].find((x) => x.source === source);
}

/** TrackSource.SCREEN_SHARE in LiveKit's protocol. */
const SCREEN_SHARE_SOURCE = 3;

/** Read from LiveKit's live permission; before the server sends one, a guest may not. */
export function mayShareScreen(p: Pick<ParticipantLike, 'permissions' | 'metadata'>): boolean {
  const perm = p.permissions;
  if (!perm) return roleOfMeta(p.metadata) !== 'guest';
  return (
    perm.canPublish &&
    (perm.canPublishSources.length === 0 || perm.canPublishSources.includes(SCREEN_SHARE_SOURCE))
  );
}

const isBoardPub = (pub: PublicationLike | undefined): boolean =>
  pub?.trackName === BOARD_TRACK_NAME;

type TileBase = Pick<TileView, 'identity' | 'name' | 'isLocal' | 'role' | 'shareAllowed'>;

const baseOf = (p: ParticipantLike): TileBase => ({
  identity: p.identity,
  name: p.name || p.identity,
  isLocal: p.isLocal,
  role: roleOfMeta(p.metadata),
  shareAllowed: mayShareScreen(p),
});

function cameraTile(p: ParticipantLike, speakingIds: ReadonlySet<string>): TileView {
  const cam = pubOf(p, 'camera');
  return {
    ...baseOf(p),
    key: p.identity,
    kind: 'camera',
    speaking: p.isSpeaking || speakingIds.has(p.identity),
    micOn: p.isMicrophoneEnabled,
    hasVideo: Boolean(cam?.track) && !cam?.isMuted,
    videoRev: revOf(cam),
    isBoard: false,
  };
}

function screenTiles(p: ParticipantLike): TileView[] {
  const screen = pubOf(p, 'screen_share');
  if (!screen?.track) return [];
  return [
    {
      ...baseOf(p),
      key: `${p.identity}:screen`,
      kind: 'screen',
      speaking: false,
      micOn: true,
      hasVideo: true,
      videoRev: revOf(screen),
      isBoard: isBoardPub(screen),
    },
  ];
}

/** The camera tile (always) and, while someone shares, a screen tile for them. */
export function tilesOf(p: ParticipantLike, speakingIds: ReadonlySet<string>): TileView[] {
  return [cameraTile(p, speakingIds), ...screenTiles(p)];
}

/** Everything the UI draws, read off the room in one pass. */
export function snapshotOf(
  room: RoomLike,
  status: RoomStatus,
  speakingIds: ReadonlySet<string>,
): RoomSnapshot {
  const everyone = [room.localParticipant, ...room.remoteParticipants.values()];
  const me = room.localParticipant;
  const boardShareOn = me.isScreenShareEnabled && isBoardPub(pubOf(me, 'screen_share'));
  return {
    status,
    tiles: everyone.flatMap((p) => tilesOf(p, speakingIds)),
    canPlayAudio: room.canPlaybackAudio,
    micOn: me.isMicrophoneEnabled,
    camOn: me.isCameraEnabled,
    shareOn: me.isScreenShareEnabled && !boardShareOn,
    boardShareOn,
    isRecording: room.isRecording ?? false,
    shareAllowed: mayShareScreen(me),
  };
}
