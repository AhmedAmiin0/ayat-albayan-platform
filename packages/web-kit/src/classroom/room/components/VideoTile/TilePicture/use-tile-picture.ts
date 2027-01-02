import { useAttachedVideo } from '@ab/web-kit/classroom/room/components/use-attached-video';
import type { TilePictureProps } from './TilePicture.types';

export function useTilePicture({ tile, attach }: TilePictureProps) {
  const ref = useAttachedVideo({ tile, attach });
  return { ref };
}
