import { cn } from '@ab/web-kit/lib/utils';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { toneClass } from '@ab/web-kit/components/ui/display/StatusChip';
import type { GlyphTileProps } from './GlyphTile.types';

/** Phones: the tile shares the header's first row with the close button. */
export function GlyphTile({ glyph }: GlyphTileProps) {
  return (
    <span
      className={cn(
        'mt-1.5 grid size-10 place-items-center rounded-full max-sm:col-start-1 max-sm:row-start-1',
        toneClass[glyph.tone],
      )}
    >
      <NuqtaGlyph shape={glyph.shape} className="size-[18px]" />
    </span>
  );
}
