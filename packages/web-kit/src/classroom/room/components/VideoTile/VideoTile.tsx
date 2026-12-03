import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { VideoTileProps } from './VideoTile.types';
import { useVideoTile } from './use-video-tile';

/**
 * One person (or one shared screen). Speaking = gold ring + the word; muted = struck glyph + the
 * word.
 */
export function VideoTile({ tile, attach, action, className }: VideoTileProps) {
  const { ref, label, videoClass, showMuted } = useVideoTile({ tile, attach });
  return (
    <li
      data-speaking={tile.speaking}
      aria-label={label}
      className={cn(
        'relative grid min-h-40 place-items-center overflow-hidden rounded-md border border-rule-strong bg-inverse text-on-inverse',
        // The ring fades (.ab-ring, --duration-press) so quick speaker changes never flicker.
        'ab-ring outline-3 outline-transparent',
        tile.speaking && 'outline-gold',
        className,
      )}
    >
      {tile.hasVideo ? (
        <video ref={ref} autoPlay playsInline muted className={videoClass} />
      ) : (
        <span aria-hidden="true" className="font-display text-5xl text-inverse-gold">
          {tile.name.trim().charAt(0)}
        </span>
      )}
      {action && <span className="absolute inset-e-1.5 top-1.5">{action}</span>}
      <span className="absolute inset-s-2 bottom-2 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md bg-inverse/85 px-2 py-0.5 text-xs">
        <span className="truncate">{label}</span>
        {showMuted && (
          <span className="flex items-center gap-1">
            <NuqtaGlyph shape="struck" />
            {t.classroom.muted}
          </span>
        )}
        {tile.speaking && (
          <span className="flex items-center gap-1 text-inverse-gold">
            <NuqtaGlyph shape="fill" />
            {t.classroom.speaking}
          </span>
        )}
      </span>
    </li>
  );
}
