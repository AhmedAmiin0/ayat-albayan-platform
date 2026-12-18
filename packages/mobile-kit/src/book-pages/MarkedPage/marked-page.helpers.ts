import { pageBandsOf, pageRingsOf } from '@ab/client-core';
import type { LessonBookPage } from '@ab/shared';
import { pageLine } from '../page-line';
import { bandFill, ringLook } from './marked-page.look';

/** The page at its own proportions, its rings' centres and bands' boxes in page pixels. */
export function markedPageView(page: LessonBookPage) {
  const { w, h } = page;
  return {
    label: pageLine(page),
    ratio: w / h,
    viewBox: `0 0 ${w} ${h}`,
    rings: pageRingsOf(page).map((r) => ({
      id: r.id,
      kind: r.k,
      cx: r.x * w,
      cy: r.y * h,
      ...ringLook(r.k, w),
    })),
    bands: pageBandsOf(page).map((b) => ({
      id: b.id,
      color: b.c,
      x: b.x * w,
      y: b.y * h,
      width: b.w * w,
      height: b.h * h,
      fill: bandFill(b.c),
    })),
  };
}
