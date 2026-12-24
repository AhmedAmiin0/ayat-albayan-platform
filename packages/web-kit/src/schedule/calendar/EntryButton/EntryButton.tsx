import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { cn } from '@ab/web-kit/lib/utils';
import {
  OWN_TITLE_LINE,
  SHAPE,
  SHOWS_MORE,
  STUDENTS,
  TONE_FILL,
  TONE_INK,
} from './entry-button.helpers';
import type { EntryButtonProps } from './EntryButton.types';

const LINE = 'w-full min-w-0 truncate';
const TIME = 'font-semibold tabular-nums';

/** One lesson as a button: glyph, time and students, then the teacher and the status word. */
export function EntryButton({ entry, label, shape, style, onPress }: EntryButtonProps) {
  const ink = TONE_INK[entry.status.tone];
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      style={style}
      onClick={onPress}
      className={cn(SHAPE[shape], TONE_FILL[entry.status.tone])}
    >
      {OWN_TITLE_LINE[shape] && <span className={cn(LINE, TIME)}>{entry.time}</span>}
      <span className={cn(LINE, 'flex items-center gap-1')}>
        <NuqtaGlyph shape={entry.status.glyph} className={ink} />
        {!OWN_TITLE_LINE[shape] && <span className={cn('shrink-0', TIME)}>{entry.time}</span>}
        <span className="min-w-0 truncate font-medium">{STUDENTS[shape](entry)}</span>
      </span>
      {SHOWS_MORE[shape] && <span className={cn(LINE, 'text-ink-2')}>{entry.detail}</span>}
      {SHOWS_MORE[shape] && <span className={cn(LINE, ink)}>{entry.status.label}</span>}
    </button>
  );
}
