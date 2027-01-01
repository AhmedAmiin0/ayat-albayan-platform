import { sourceLine } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { TypedSourceProps } from './TypedSource.types';

/** The credit and source line every typed book ends with (docs/74 Phase 2). */
export function TypedSource({ book }: TypedSourceProps) {
  const line = sourceLine(book, t.bookRoom.typed, mushafNumber);
  return (
    <footer
      data-testid="typed-source"
      className="grid gap-1 border-t border-rule pt-3 text-xs text-ink-3"
    >
      <p>{line.credit}</p>
      <p dir="auto" className="break-words">
        {line.source}
      </p>
    </footer>
  );
}
