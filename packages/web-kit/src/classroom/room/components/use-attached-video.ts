import { useEffect, type RefObject } from 'react';
import type { AttachVideo, TileView } from './room-types';

/** Attaches the tile's track to its <video> while it has one, again on every track change. */
export function useAttachedVideo(
  ref: RefObject<HTMLVideoElement | null>,
  tile: TileView,
  attach: AttachVideo,
): void {
  useEffect(() => {
    const el = ref.current;
    return tile.hasVideo && el ? attach(tile.key, el) : undefined;
  }, [ref, tile.key, tile.hasVideo, tile.videoRev, attach]);
}
