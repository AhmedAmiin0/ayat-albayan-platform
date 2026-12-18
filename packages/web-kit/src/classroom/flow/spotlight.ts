import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { layoutOf, type RoomLayout } from '@ab/web-kit/classroom/room/livekit/stage';

const isTeacherCamera = (x: TileView): boolean =>
  !x.isLocal && x.kind === 'camera' && x.role === 'teacher';

/** Nothing shared yet and more than one person: the grid could give the teacher the stage. */
const canSpotlight = (base: RoomLayout, tiles: readonly TileView[]): boolean =>
  base.mode === 'grid' && tiles.length > 1;

/** How this viewer sees the room: the family's teacher spotlight and the tile they enlarged. */
export interface RoomView {
  spotlight: boolean;
  /** The key of the tile this viewer tapped big (docs/78 «Big view»), or null. */
  focused: string | null;
}

const onStage = (stage: TileView, tiles: readonly TileView[]): RoomLayout => ({
  mode: 'stage',
  board: false,
  stage,
  strip: tiles.filter((x) => x !== stage),
});

/**
 * The room's layout (stage.ts). The tile this viewer enlarged comes first; else for the family
 * the teacher's camera while nothing is shared (boards FamRoomWebLive / FamRoomPhoneLive); a
 * screen, the board or the video wins when nothing is focused.
 */
export function roomLayout(
  tiles: readonly TileView[],
  boardVisible: boolean,
  view: RoomView,
): RoomLayout {
  const focused = tiles.find((x) => x.key === view.focused);
  if (focused) return onStage(focused, tiles);
  const base = layoutOf(tiles, boardVisible);
  const lead = view.spotlight && canSpotlight(base, tiles);
  const teacher = lead ? tiles.find(isTeacherCamera) : undefined;
  return teacher ? onStage(teacher, tiles) : base;
}

/** Nobody else in the room yet: only one's own camera (and nothing shared). */
export const isAlone = (tiles: readonly TileView[]): boolean => tiles.every((x) => x.isLocal);

export const ownTile = (tiles: readonly TileView[]): TileView | undefined =>
  tiles.find((x) => x.isLocal);
