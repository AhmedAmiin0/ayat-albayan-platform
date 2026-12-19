import { useBookStatus, useBookTool, type PagePoint } from '@ab/client-core/books';
import { useRef, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette, type, useTheme } from '../../../../theme';
import { mushafNumber } from '../../../mushaf/look';
import type { BookCanvasProps } from './BookCanvas.types';

const pointOf = (e: GestureResponderEvent): PagePoint => ({
  x: e.nativeEvent.locationX,
  y: e.nativeEvent.locationY,
});

/**
 * The signed page at the screen's width and its own proportions; a tap places what the pen holds
 * and a drag with the highlighter draws a band, both in points on the drawn page.
 */
export function useBookCanvas({ room, pen, read, page: shown }: BookCanvasProps) {
  const { canMark } = useBookStatus(room.store);
  const highlights = useBookTool(pen) === 'highlight';
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  // Where the finger went down: read on release, never drawn, so no render is needed.
  const start = useRef<PagePoint | null>(null);
  const page = read.data?.page ?? null;
  const box = { w: width, h: page ? (width * page.h) / page.w : 0 };
  return {
    paper: palette.light.raised,
    // A drag with the highlighter keeps the touch; the page scroll takes any other.
    yields: () => !highlights,
    cancel: () => {
      start.current = null;
    },
    note: { fontSize: type.size.sm, color: color.ink2, textAlign: 'center' as const },
    read,
    page,
    box,
    canMark,
    label: canMark ? t.bookRoom.canvas : t.bookRoom.stage,
    alt: t.bookRoom.page.replace('{page}', mushafNumber(shown)),
    retry: () => void read.refetch(),
    layout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width),
    grant: (e: GestureResponderEvent) => {
      start.current = highlights ? pointOf(e) : null;
    },
    release: (e: GestureResponderEvent) => {
      const [from, end] = [start.current, pointOf(e)];
      start.current = null;
      if (from === null) pen.tap(end, box);
      else pen.drag(from, end, box);
    },
  };
}
