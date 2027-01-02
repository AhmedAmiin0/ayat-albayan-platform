import type { ReactNode } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { CameraTurning } from '@ab/web-kit/classroom/room/components/TurnCamera';
import type { TileEnlarge } from './ParticipantGrid.types';
import { gridColumns } from '@ab/web-kit/classroom/room/livekit/stage';
import { VideoTile } from '@ab/web-kit/classroom/room/components/VideoTile';

export interface TileSlots {
  attach: (tileKey: string, el: HTMLVideoElement) => () => void;
  /** The staff's tools for a tile of the grid. */
  actionFor: (tile: TileView) => ReactNode;
  enlarge?: TileEnlarge | undefined;
  /** One's own tile turns the camera. */
  turn?: CameraTurning | undefined;
}

/** Nothing shared: the cameras split the space evenly (1 / 2 / 4 / 6 …), sized by the grid's own width. */
export function ParticipantGrid(props: TileSlots & { tiles: TileView[] }) {
  const { tiles, attach, actionFor, enlarge, turn } = props;
  return (
    <section aria-label={t.classroom.title} className="@container min-h-0 flex-1 overflow-y-auto">
      <ul
        className={cn(
          'grid h-full auto-rows-[minmax(10rem,1fr)] gap-2 sm:gap-3',
          gridColumns(tiles.length),
        )}
      >
        {tiles.map((tile) => (
          <VideoTile
            key={tile.key}
            tile={tile}
            attach={attach}
            action={actionFor(tile)}
            enlarge={enlarge}
            turn={turn}
          />
        ))}
      </ul>
    </section>
  );
}
