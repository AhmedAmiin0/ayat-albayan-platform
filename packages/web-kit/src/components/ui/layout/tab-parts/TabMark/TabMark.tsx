import type { StatusStyle } from '@ab/money';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_TONE } from './tab-mark.helpers';

/** A status tab's mark before its word: the nuqta shape in its tone, hidden from screen readers. */
export function TabMark({ tone, glyph }: StatusStyle) {
  return (
    <span data-tone={tone} aria-hidden="true" className={cn('me-1.5 inline-flex', MARK_TONE[tone])}>
      <NuqtaGlyph shape={glyph} />
    </span>
  );
}
