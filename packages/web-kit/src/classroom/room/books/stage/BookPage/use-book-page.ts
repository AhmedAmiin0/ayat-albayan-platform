import { toScreen, useBookStatus, type PagePoint } from '@ab/client-core/books';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookPageProps } from './BookPage.types';
import { CURSOR_START, keyStep, tapOf } from './book-page.helpers';

/** The image, a tap that places what the pen holds, and the keyboard cursor that does the same. */
export function useBookPage({ room, view, pen }: BookPageProps) {
  const { page, w, h, url } = view.page;
  const box = { w, h };
  const { canMark } = useBookStatus(room.store);
  const [cursor, setCursor] = useState<PagePoint>(CURSOR_START);
  return {
    url,
    box,
    alt: t.bookRoom.page.replace('{page}', mushafNumber(page)),
    label: canMark ? t.bookRoom.canvas : t.bookRoom.stage,
    canMark,
    cursor: canMark ? cursor : null,
    tap: (e: PointerEvent<SVGSVGElement>) => {
      const at = tapOf(e);
      if (canMark && at.box.w > 0) pen.tap(at.px, at.box);
    },
    keyDown: (e: KeyboardEvent<SVGSVGElement>) => {
      const step = keyStep(cursor, e);
      if (!canMark || step === null) return;
      e.preventDefault();
      setCursor(step.cursor);
      if (step.place) pen.tap(toScreen(step.cursor, box), box);
    },
  };
}
