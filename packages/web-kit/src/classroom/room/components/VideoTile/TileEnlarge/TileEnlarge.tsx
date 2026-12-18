import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { TileEnlargeProps } from './TileEnlarge.types';

const V = t.classroom.video;

/** This viewer's big view of one tile (docs/78): enlarge it, or return from it. */
export function TileEnlarge({ tile, name, enlarge }: TileEnlargeProps) {
  if (!enlarge) return null;
  const big = enlarge.focused === tile.key;
  return (
    <RoomButton
      icon={big ? 'minimize' : 'maximize'}
      label={big ? V.back : V.enlarge.replace('{name}', name)}
      on={big}
      data-testid="tile-enlarge"
      className="absolute inset-s-1.5 top-1.5"
      onClick={() => enlarge.toggle(tile.key)}
    />
  );
}
