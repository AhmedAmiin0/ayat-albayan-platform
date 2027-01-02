import type { VideoTileProps } from '@ab/web-kit/classroom/room/components/VideoTile/VideoTile.types';

export interface TileEnlargeProps extends Pick<VideoTileProps, 'tile' | 'enlarge'> {
  /** The tile's spoken name. */
  name: string;
  strip: boolean;
}
