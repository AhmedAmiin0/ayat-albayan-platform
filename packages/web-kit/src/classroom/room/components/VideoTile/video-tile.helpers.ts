import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

/**
 * The strip's own size. A camera is upright, as a phone sends it: in a flat tile its eyes and mouth
 * are cut, or lie under the name and the sign.
 */
export const STRIP_TILE = {
  camera: 'aspect-3/4 min-h-0 w-24 shrink-0 sm:w-30',
  screen: 'aspect-video min-h-0 w-32 shrink-0 sm:w-40',
} as const satisfies Record<TileView['kind'], string>;

const SCREEN = { board: t.classroom.boardOf, screen: t.classroom.screenOf } as const;

/** The tile's spoken name: whose camera, screen or board it is. */
export function tileLabel(tile: TileView): string {
  if (tile.kind === 'screen') {
    return SCREEN[tile.isBoard ? 'board' : 'screen'].replace('{name}', tile.name);
  }
  return tile.isLocal ? `${tile.name} (${t.classroom.you})` : tile.name;
}
