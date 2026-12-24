import { cn, Icon } from '@ab/web-kit';
import type { IconTileProps } from './IconTile.types';

/** The square before a row's name; quiet while what the row stands for is off. */
export function IconTile({ name, quiet = false }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-md',
        quiet ? 'bg-sunk text-ink-3' : 'bg-ok-soft text-lapis',
      )}
    >
      <Icon name={name} />
    </span>
  );
}
