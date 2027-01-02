import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { tileLabel } from '@ab/web-kit/classroom/room/components/VideoTile/video-tile.helpers';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { TileNameProps } from './TileName.types';
import { SLIM } from './tile-name.helpers';

/** Speaking = gold ring + the word; muted = struck glyph + the word, never colour alone. */
export function TileName({ tile, strip }: TileNameProps) {
  const word = cn(strip && 'max-sm:sr-only');
  return (
    <span
      className={cn(
        'absolute inset-s-2 bottom-2 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md bg-inverse/85 px-2 py-0.5 text-xs',
        strip && SLIM,
      )}
    >
      <span className="truncate">{tileLabel(tile)}</span>
      {tile.kind === 'camera' && !tile.micOn && (
        <span className="flex items-center gap-1">
          <NuqtaGlyph shape="struck" />
          <span className={word}>{t.classroom.muted}</span>
        </span>
      )}
      {tile.speaking && (
        <span className="flex items-center gap-1 text-inverse-gold">
          <NuqtaGlyph shape="fill" />
          <span className={word}>{t.classroom.speaking}</span>
        </span>
      )}
    </span>
  );
}
