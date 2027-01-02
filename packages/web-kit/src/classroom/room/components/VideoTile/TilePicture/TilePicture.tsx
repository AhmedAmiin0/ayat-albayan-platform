import { cn } from '@ab/web-kit/lib/utils';
import type { TilePictureProps } from './TilePicture.types';
import { isMirrored } from './tile-picture.helpers';
import { useTilePicture } from './use-tile-picture';

/**
 * The picture out of the tile's flow: in it, an upright picture grows to its own height and is cut
 * from the bottom instead of filling the tile from its middle. Without a picture: the first letter.
 */
export function TilePicture({ tile, attach }: TilePictureProps) {
  const { ref } = useTilePicture({ tile, attach });
  if (!tile.hasVideo) {
    return (
      <span aria-hidden="true" className="font-display text-5xl text-inverse-gold">
        {tile.name.trim().charAt(0)}
      </span>
    );
  }
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className={cn(
        'absolute inset-0 size-full object-cover',
        tile.kind === 'screen' && 'object-contain',
        isMirrored(tile) && '-scale-x-100',
      )}
    />
  );
}
