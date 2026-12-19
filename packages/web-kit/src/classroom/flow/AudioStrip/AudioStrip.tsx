import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { AudioStripProps } from './AudioStrip.types';

const STRIP =
  '-mx-3 flex animate-drop-in flex-wrap items-center justify-center gap-x-3 gap-y-2 border-y border-act/25 bg-act-soft px-3 py-2 sm:-mx-4';

const lineOf = (failed: boolean): string =>
  failed ? t.classroom.error.audio_failed : t.classroom.audioBlocked;

/**
 * Over the stage while the browser holds the room's sound back, in words and not colour alone.
 * Any tap or key anywhere plays it; the button is the target for a keyboard or a screen reader.
 * The status line stays mounted, empty while the sound plays, so a screen reader announces it.
 */
export function AudioStrip({ blocked, failed, onPlay }: AudioStripProps) {
  const line = blocked ? lineOf(failed) : '';
  return (
    <div className={blocked ? STRIP : 'sr-only'}>
      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-ink">
        {blocked && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-act" />}
        {line}
      </p>
      {blocked && (
        <Button type="button" size="sm" className="sm:min-h-11" onClick={onPlay}>
          {t.classroom.enableAudio}
        </Button>
      )}
    </div>
  );
}
