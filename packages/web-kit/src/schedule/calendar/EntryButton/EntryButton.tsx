import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { cn } from '@ab/web-kit/lib/utils';
import {
  FIRST_LINE,
  OWN_TITLE_LINE,
  SHAPE,
  SHOWS_MORE,
  TIME_FIT,
  TONE_FILL,
  TONE_INK,
} from './entry-button.helpers';
import type { EntryButtonProps } from './EntryButton.types';

/** One lesson as a button: glyph, time and students, then the teacher and the status word. */
export function EntryButton({ entry, label, shape, style, onPress }: EntryButtonProps) {
  const ink = TONE_INK[entry.status.tone];
  const first = FIRST_LINE[shape](entry);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      style={style}
      onClick={onPress}
      className={cn(SHAPE[shape], TONE_FILL[entry.status.tone])}
    >
      <span className="flex min-w-0 items-center gap-1 truncate">
        <NuqtaGlyph shape={entry.status.glyph} className={ink} />
        <span className={cn(TIME_FIT[shape], 'font-semibold tabular-nums')}>{entry.time}</span>
        <span className="min-w-0 truncate font-medium">{first}</span>
      </span>
      {OWN_TITLE_LINE[shape] && <span className="min-w-0 truncate font-medium">{entry.title}</span>}
      {SHOWS_MORE[shape] && <span className="min-w-0 truncate text-ink-2">{entry.detail}</span>}
      {SHOWS_MORE[shape] && (
        <span className={cn('min-w-0 truncate', ink)}>{entry.status.label}</span>
      )}
    </button>
  );
}
