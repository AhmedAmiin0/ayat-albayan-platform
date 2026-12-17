import { Suspense } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MushafSlotProps } from './MushafSlot.types';
import { LazyMushafStage } from './mushaf-stage.lazy';

/** The stage area while the page is shared: the page UI from its own chunk. */
export function MushafSlot({ room }: MushafSlotProps) {
  return (
    <Suspense
      fallback={
        <p role="status" className="grid size-full place-items-center text-sm text-ink-2">
          {t.mushaf.loading}
        </p>
      }
    >
      <LazyMushafStage room={room} />
    </Suspense>
  );
}
