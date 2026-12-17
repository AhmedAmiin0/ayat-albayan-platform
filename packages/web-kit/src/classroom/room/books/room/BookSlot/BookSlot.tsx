import { Suspense } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookSlotProps } from './BookSlot.types';
import { LazyBookStage } from './book-stage.lazy';

/** The stage area while a book is shared: the page UI from its own chunk. */
export function BookSlot({ room }: BookSlotProps) {
  return (
    <Suspense
      fallback={
        <p role="status" className="grid size-full place-items-center text-sm text-ink-2">
          {t.bookRoom.loading}
        </p>
      }
    >
      <LazyBookStage room={room} />
    </Suspense>
  );
}
