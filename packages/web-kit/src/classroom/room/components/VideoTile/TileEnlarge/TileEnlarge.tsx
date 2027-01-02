import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import { cn } from '@ab/web-kit/lib/utils';
import type { TileEnlargeProps } from './TileEnlarge.types';

/** A phone's strip picture is the button itself: only a small sign in its corner is drawn. */
const WHOLE_TILE =
  'max-sm:inset-0 max-sm:size-full max-sm:place-items-start max-sm:bg-transparent max-sm:p-1 max-sm:hover:bg-transparent';
const SIGN = 'max-sm:size-6 max-sm:rounded-md max-sm:bg-card/85 max-sm:p-1';

/**
 * This viewer's big view of one tile (docs/78): an icon only, so it fits a strip tile beside the
 * staff actions; its name says whose view it enlarges.
 */
export function TileEnlarge({ tile, name, enlarge, strip }: TileEnlargeProps) {
  if (!enlarge) return null;
  return (
    <IconButton
      type="button"
      label={t.classroom.video.enlarge.replace('{name}', name)}
      title={t.classroom.video.enlarge.replace('{name}', name)}
      data-testid="tile-enlarge"
      className={cn('absolute inset-s-1.5 top-1.5 bg-card text-ink', strip && WHOLE_TILE)}
      onClick={() => enlarge.toggle(tile.key)}
    >
      <RoomIcon name="maximize" {...(strip && { className: SIGN })} />
    </IconButton>
  );
}
