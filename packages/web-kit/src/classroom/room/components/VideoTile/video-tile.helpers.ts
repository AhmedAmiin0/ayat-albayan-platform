import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

/** The strip's own size; the page beside it decides the width from `lg`. */
export const STRIP_TILE = 'aspect-3/4 min-h-0 w-24 shrink-0 sm:aspect-video sm:w-40';

const SCREEN = { board: t.classroom.boardOf, screen: t.classroom.screenOf } as const;

/** The tile's spoken name: whose camera, screen or board it is. */
export function tileLabel(tile: TileView): string {
  if (tile.kind === 'screen') {
    return SCREEN[tile.isBoard ? 'board' : 'screen'].replace('{name}', tile.name);
  }
  return tile.isLocal ? `${tile.name} (${t.classroom.you})` : tile.name;
}
