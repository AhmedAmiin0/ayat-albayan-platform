import { BAND_MIN_H } from '@ab/shared';
import type { BandBox, PagePoint } from './book.types';

const PLACES = 10_000;
/** Narrower than this is a tap, not a drag across words. */
const BAND_MIN_W = 0.01;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const round = (v: number): number => Math.round(v * PLACES) / PLACES;
// A size rounds down, so the band never crosses the edge its corner was rounded towards.
const floor = (v: number): number => Math.floor(v * PLACES + 1e-6) / PLACES;

function rowsOf(start: PagePoint, end: PagePoint, rowH: number): { y: number; h: number } {
  const flat = Math.abs(end.y - start.y) < rowH;
  const tall = Math.max(flat ? rowH : Math.abs(end.y - start.y), BAND_MIN_H);
  const h = floor(Math.min(tall, 1));
  const top = flat ? start.y - tall / 2 : Math.min(start.y, end.y);
  return { y: round(Math.min(Math.max(top, 0), 1 - h)), h };
}

/**
 * A drag on the page (page units) as a band, whichever way it went: a flat drag covers the start's
 * row, a taller one the rows it crossed; never thinner than BAND_MIN_H, always on the page.
 */
export function bandOf(start: PagePoint, end: PagePoint, rowH: number): BandBox {
  const left = clamp01(Math.min(start.x, end.x));
  const x = round(left);
  const w = floor(Math.min(clamp01(Math.max(start.x, end.x)) - left, 1 - x));
  return { x, w, ...rowsOf(start, end, rowH) };
}

export const hasWidth = (band: BandBox): boolean => band.w >= BAND_MIN_W;

/** The point lies on the band. */
export const covers = (band: BandBox, at: PagePoint): boolean =>
  at.x >= band.x && at.x <= band.x + band.w && at.y >= band.y && at.y <= band.y + band.h;
