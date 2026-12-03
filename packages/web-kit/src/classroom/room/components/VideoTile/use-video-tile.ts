import { useRef } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { useAttachedVideo } from '@ab/web-kit/classroom/room/components/use-attached-video';
import type { VideoTileProps, VideoTileView } from './VideoTile.types';

const label = (tile: TileView): string => {
  if (tile.isBoard) return t.classroom.boardOf.replace('{name}', tile.name);
  if (tile.kind === 'screen') return t.classroom.screenOf.replace('{name}', tile.name);
  return tile.isLocal ? `${tile.name} (${t.classroom.you})` : tile.name;
};

const videoClassOf = (tile: TileView): string =>
  cn(
    'size-full object-cover',
    tile.kind === 'screen' && 'object-contain',
    tile.isLocal && tile.kind === 'camera' && '-scale-x-100',
  );

/** The tile's <video> ref (attached while it has a track) and what its overlay says. */
export function useVideoTile({ tile, attach }: VideoTileProps): VideoTileView {
  const ref = useRef<HTMLVideoElement>(null);
  useAttachedVideo(ref, tile, attach);
  return {
    ref,
    label: label(tile),
    videoClass: videoClassOf(tile),
    showMuted: tile.kind === 'camera' && !tile.micOn,
  };
}
