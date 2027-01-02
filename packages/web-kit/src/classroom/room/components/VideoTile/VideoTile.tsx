import { cn } from '@ab/web-kit/lib/utils';
import { TurnCamera } from '@ab/web-kit/classroom/room/components/TurnCamera';
import { TileEnlarge } from './TileEnlarge';
import { TileName } from './TileName';
import { TilePicture } from './TilePicture';
import type { VideoTileProps } from './VideoTile.types';
import { STRIP_TILE, tileLabel } from './video-tile.helpers';

/** One person (or one shared screen). The ring fades, so quick speaker changes never flicker. */
export function VideoTile(props: VideoTileProps) {
  const { tile, attach, action, enlarge, turn, strip = false, className } = props;
  return (
    <li
      data-speaking={tile.speaking}
      aria-label={tileLabel(tile)}
      className={cn(
        'ab-ring @container relative grid min-h-40 place-items-center overflow-hidden rounded-md border border-rule-strong bg-inverse text-on-inverse outline-3 outline-transparent',
        tile.speaking && 'outline-gold',
        strip && STRIP_TILE[tile.kind],
        className,
      )}
    >
      <TilePicture tile={tile} attach={attach} />
      {action && !strip && (
        <span className="absolute inset-e-1.5 top-1.5 @max-3xs:hidden">{action}</span>
      )}
      <TileEnlarge tile={tile} name={tileLabel(tile)} enlarge={enlarge} strip={strip} />
      <TurnCamera
        tile={tile}
        turn={turn}
        small={strip}
        className={cn('absolute', strip ? 'inset-e-0 top-0' : 'inset-e-1.5 top-1.5')}
      />
      <TileName tile={tile} strip={strip} />
    </li>
  );
}
