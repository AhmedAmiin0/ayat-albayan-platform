import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { AudioStripProps } from './AudioStrip.types';

/**
 * Over the stage while the browser holds the room's sound back, in words and not colour alone.
 * Any tap or key anywhere plays it; the button is the target for a keyboard or a screen reader.
 */
export function AudioStrip({ blocked, onPlay }: AudioStripProps) {
  if (!blocked) return null;
  return (
    <section
      aria-label={t.classroom.audioBlocked}
      className="-mx-3 flex animate-drop-in flex-wrap items-center justify-center gap-x-3 gap-y-2 bg-gold-wash px-3 py-2 sm:-mx-4"
    >
      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />
        {t.classroom.audioBlocked}
      </p>
      <Button type="button" size="sm" onClick={onPlay}>
        {t.classroom.enableAudio}
      </Button>
    </section>
  );
}
