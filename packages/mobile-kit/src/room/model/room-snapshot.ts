import { isFamilySide, roleOfMeta } from '@ab/schedule';
import type { RoomSnapshot, RoomStatus, RoomTile } from './room-types';

// The few LiveKit shapes the grid reads, structurally (livekit-client is loaded lazily, docs/35):
// the tiles are built here, purely, so the grid is tested without the SDK.

export type SourceName = 'camera' | 'screen_share';

export interface PublicationLike {
  isMuted: boolean;
  track?: unknown;
  trackName?: string | undefined;
  /** The size its sender told LiveKit. */
  dimensions?: { width: number; height: number } | undefined;
}

export interface ParticipantLike {
  identity: string;
  name?: string | undefined;
  /** The token's metadata: `{"role": …}` (participantMeta). */
  metadata?: string | undefined;
  isSpeaking: boolean;
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  /** LiveKit's live permission; absent until the server sends one. */
  permissions?: { canPublish: boolean; canPublishSources: readonly number[] } | undefined;
}

export interface RoomLike<P extends ParticipantLike> {
  local: P;
  remotes: readonly P[];
  /** LiveKit's egress is recording the room. */
  recording: boolean;
  /** One's own camera is the front one. */
  front: boolean;
  /** LiveKit reconnected and could not bring one's own camera back. */
  camLost: boolean;
  /** The participant's publication of a source, if any. */
  publication: (p: P, source: SourceName) => PublicationLike | undefined;
  /** A track reference for the platform's Video. */
  videoRef: (p: P, source: SourceName) => unknown;
}

const shown = (pub: PublicationLike | undefined): boolean =>
  Boolean(pub?.track) && pub?.isMuted === false;

/**
 * The name our apps give their own camera's track. They tell LiveKit the size of the phone's
 * sensor, which lies on its side, while the app is locked upright and so is every picture it sends.
 */
export const UPRIGHT_CAMERA = 'camera-upright';

const shapeOf = ({ width, height }: { width: number; height: number }): number | null =>
  width > 0 && height > 0 ? width / height : null;

/** Width over height of a picture as it is drawn. */
function ratioOf(pub: PublicationLike | undefined): number | null {
  const told = pub?.dimensions ? shapeOf(pub.dimensions) : null;
  if (told === null) return null;
  return pub?.trackName === UPRIGHT_CAMERA ? Math.min(told, 1 / told) : told;
}

function tilesOf<P extends ParticipantLike>(room: RoomLike<P>, p: P, local: boolean): RoomTile[] {
  const name = p.name?.trim() ? p.name.trim() : p.identity;
  const base = {
    identity: p.identity,
    role: roleOfMeta(p.metadata),
    name,
    local,
    micOn: p.isMicrophoneEnabled,
    camOn: p.isCameraEnabled,
    speaking: p.isSpeaking,
  };
  const cam = room.publication(p, 'camera');
  const tiles: RoomTile[] = [
    {
      ...base,
      key: `${p.identity}:camera`,
      screen: false,
      video: shown(cam) ? room.videoRef(p, 'camera') : null,
      ratio: ratioOf(cam),
    },
  ];
  const share = room.publication(p, 'screen_share');
  if (shown(share)) {
    tiles.push({
      ...base,
      key: `${p.identity}:screen`,
      screen: true,
      video: room.videoRef(p, 'screen_share'),
      ratio: ratioOf(share),
    });
  }
  return tiles;
}

/** LiveKit's TrackSource.SCREEN_SHARE in a permission's canPublishSources. */
const SCREEN_SHARE_SOURCE = 3;

/** Read from LiveKit's live permission; before the server sends one, the family side may not. */
function mayShareScreen(p: ParticipantLike): boolean {
  const perm = p.permissions;
  if (!perm) return !isFamilySide(roleOfMeta(p.metadata));
  const sources = perm.canPublishSources;
  return perm.canPublish && (sources.length === 0 || sources.includes(SCREEN_SHARE_SOURCE));
}

/** Everyone's tiles (oneself included) and one's own mic / camera state. */
export function snapshotOf<P extends ParticipantLike>(
  room: RoomLike<P>,
  status: RoomStatus,
): RoomSnapshot {
  const tiles = [
    ...tilesOf(room, room.local, true),
    ...room.remotes.flatMap((p) => tilesOf(room, p, false)),
  ];
  return {
    status,
    tiles,
    micOn: room.local.isMicrophoneEnabled,
    camOn: room.local.isCameraEnabled,
    recording: room.recording,
    front: room.front,
    camLost: room.camLost,
    shareOn: shown(room.publication(room.local, 'screen_share')),
    shareAllowed: mayShareScreen(room.local),
  };
}
