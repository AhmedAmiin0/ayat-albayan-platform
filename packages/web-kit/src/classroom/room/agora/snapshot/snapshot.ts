import { isFamilySide } from '@ab/schedule';
import type { RoomSnapshot, TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { OtherView, OwnView, SnapshotInput, VideoRev } from './snapshot.types';

type Who = Pick<TileView, 'identity' | 'name' | 'role' | 'isLocal' | 'shareAllowed'>;
type Camera = Pick<OwnView, 'speaking' | 'micOn' | 'camera'>;

/** Until the api says otherwise the family side may not share, as on LiveKit. */
export const mayShare = ({ person, role }: Pick<OwnView, 'person' | 'role'>): boolean =>
  person?.share_allowed ?? !isFamilySide(role);

const ownSeat = (me: OwnView): Who => ({
  identity: me.identity,
  name: me.person?.name || t.classroom.roles[me.role],
  role: me.role,
  isLocal: true,
  shareAllowed: mayShare(me),
});

const NAMELESS = { name: '', role: null, share_allowed: false };

function otherSeat({ identity, person }: OtherView): Who {
  const { name, role, share_allowed } = person ?? NAMELESS;
  return {
    identity,
    name: name || t.classroom.roles.guest,
    role,
    isLocal: false,
    shareAllowed: share_allowed,
  };
}

/** The key of a person's screen tile; their camera's key is the identity itself. */
export const screenKey = (identity: string): string => `${identity}:screen`;

const cameraTile = (who: Who, { speaking, micOn, camera }: Camera): TileView => ({
  ...who,
  key: who.identity,
  kind: 'camera',
  speaking: speaking && micOn,
  micOn,
  hasVideo: camera !== '',
  videoRev: camera,
  isBoard: false,
});

const screenTile = (who: Who, video: VideoRev, isBoard: boolean): TileView => ({
  ...who,
  key: screenKey(who.identity),
  kind: 'screen',
  speaking: false,
  micOn: true,
  hasVideo: true,
  videoRev: video,
  isBoard,
});

/** The camera tile (always) and, while they share, a screen tile. */
function otherTiles(other: OtherView): TileView[] {
  const who = otherSeat(other);
  const isBoard = other.person?.screen_kind === 'board';
  const screens = other.screen === '' ? [] : [screenTile(who, other.screen, isBoard)];
  return [cameraTile(who, other), ...screens];
}

function ownTiles(me: OwnView): TileView[] {
  const who = ownSeat(me);
  const { share } = me;
  return [
    cameraTile(who, me),
    ...(share ? [screenTile(who, share.video, share.kind === 'board')] : []),
  ];
}

/** Everything the UI draws, in the shape LiveKit's room gives it. */
export function snapshotOf({
  me,
  others,
  canPlayAudio,
}: SnapshotInput): Omit<RoomSnapshot, 'status' | 'signalled'> {
  return {
    tiles: [...ownTiles(me), ...others.flatMap(otherTiles)],
    canPlayAudio,
    micOn: me.micOn,
    camOn: me.camera !== '',
    shareOn: me.share?.kind === 'screen',
    boardShareOn: me.share?.kind === 'board',
    // Nothing is recorded on Agora (docs/82 §1).
    isRecording: false,
    shareAllowed: mayShare(me),
  };
}
