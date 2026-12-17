import type { PageBox, PagePoint } from './book.types';

const PLACES = 10_000;

/** 0–1, rounded to four decimals: a tap a little off the image still lands on its edge. */
const unit = (value: number): number =>
  Math.round(Math.min(1, Math.max(0, value)) * PLACES) / PLACES;

/** A tap in CSS pixels on the rendered image → page units, the same spot on any screen. */
export const toPageUnits = (px: PagePoint, box: PageBox): PagePoint => ({
  x: unit(px.x / box.w),
  y: unit(px.y / box.h),
});

/** Page units → CSS pixels on an image of this size. */
export const toScreen = (at: PagePoint, box: PageBox): PagePoint => ({
  x: at.x * box.w,
  y: at.y * box.h,
});
