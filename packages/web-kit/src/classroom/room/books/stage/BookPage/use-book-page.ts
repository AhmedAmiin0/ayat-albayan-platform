import { useBookStatus, usePagePointers, usePageRings } from '@ab/client-core/books';
import type { PointerEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookPageProps } from './BookPage.types';
import { tapOf } from './book-page.helpers';

/** The image, the rings and pointers on it, and a tap that places what the pen holds. */
export function useBookPage({ room, view, pen }: BookPageProps) {
  const { page, w, h, url } = view.page;
  const { canMark } = useBookStatus(room.store);
  return {
    url,
    w,
    h,
    alt: t.bookRoom.page.replace('{page}', mushafNumber(page)),
    label: canMark ? t.bookRoom.canvas : t.bookRoom.stage,
    canMark,
    rings: usePageRings(room.store),
    pointers: usePagePointers(room.store),
    tap: (e: PointerEvent<SVGSVGElement>) => {
      const at = tapOf(e);
      if (canMark && at.box.w > 0) pen.tap(at.px, at.box);
    },
  };
}
