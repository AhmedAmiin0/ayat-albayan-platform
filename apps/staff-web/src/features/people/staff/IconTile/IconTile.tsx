import { cn, Icon } from '@ab/web-kit';
import { TILE_LOOK } from './icon-tile.helpers';
import type { IconTileProps } from './IconTile.types';

/** The square before a row's name. */
export function IconTile({ name, tone = 'soft' }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid size-10 shrink-0 place-items-center rounded-md', TILE_LOOK[tone])}
    >
      <Icon name={name} />
    </span>
  );
}
