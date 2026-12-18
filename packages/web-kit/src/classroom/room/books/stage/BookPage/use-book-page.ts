import { toScreen, useBookStatus, useBookTool, type PagePoint } from '@ab/client-core/books';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookPageProps } from './BookPage.types';
import { CURSOR_START, keyStep, tapOf } from './book-page.helpers';

/**
 * The image, a tap that places what the pen holds, a drag that draws a band with the
 * highlighter, and the keyboard cursor that does both (Enter twice for a band's two ends).
 */
export function useBookPage({ room, view, pen }: BookPageProps) {
  const { page, w, h, url } = view.page;
  const box = { w, h };
  const { canMark } = useBookStatus(room.store);
  const highlights = useBookTool(pen) === 'highlight';
  const [cursor, setCursor] = useState<PagePoint>(CURSOR_START);
  const [start, setStart] = useState<PagePoint | null>(null);
  const [anchor, setAnchor] = useState<PagePoint | null>(null);
  const band = (at: PagePoint) => {
    if (anchor !== null) pen.drag(toScreen(anchor, box), toScreen(at, box), box);
    setAnchor(anchor === null ? at : null);
  };
  const place = (at: PagePoint) => {
    if (highlights) band(at);
    else pen.tap(toScreen(at, box), box);
  };
  return {
    url,
    box,
    alt: t.bookRoom.page.replace('{page}', mushafNumber(page)),
    label: canMark ? t.bookRoom.canvas : t.bookRoom.stage,
    canMark,
    cursor: canMark ? cursor : null,
    anchored: canMark && highlights && anchor !== null,
    down: (e: PointerEvent<SVGSVGElement>) => {
      // A band's drag keeps reporting to the page when the pointer leaves it.
      if (highlights) e.currentTarget.setPointerCapture(e.pointerId);
      setStart(highlights ? tapOf(e).px : null);
    },
    cancel: () => setStart(null),
    up: (e: PointerEvent<SVGSVGElement>) => {
      const at = tapOf(e);
      setStart(null);
      if (!canMark || at.box.w <= 0) return;
      if (start === null) pen.tap(at.px, at.box);
      else pen.drag(start, at.px, at.box);
    },
    keyDown: (e: KeyboardEvent<SVGSVGElement>) => {
      const step = keyStep(cursor, e);
      if (!canMark || step === null) return;
      e.preventDefault();
      setCursor(step.cursor);
      if (step.place) place(step.cursor);
    },
  };
}
