import { useEffect, useRef } from 'react';
import type { AttachVideo } from './VideoTile';
import type { TileView } from './room-types';

interface AttachInput {
  tile: Pick<TileView, 'key' | 'hasVideo' | 'videoRev'>;
  attach: AttachVideo;
}

/** The <video> that shows the tile's track, attached again whenever the track behind it changes. */
export function useAttachedVideo({ tile, attach }: AttachInput) {
  const ref = useRef<HTMLVideoElement>(null);
  const { key, hasVideo, videoRev } = tile;
  useEffect(() => {
    const el = ref.current;
    return hasVideo && el ? attach(key, el) : undefined;
  }, [key, hasVideo, videoRev, attach]);
  return ref;
}
