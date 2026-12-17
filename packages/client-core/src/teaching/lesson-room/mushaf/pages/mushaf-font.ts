import { MUSHAF_FONT_FAMILY, MUSHAF_FONT_PATH, MUSHAF_FONT_TTF_PATH } from '@ab/shared/mushaf';
import type { MushafFontPort } from './mushaf-files.port';

const loads = new WeakMap<MushafFontPort, Promise<void>>();

/** Loads the mushaf font once per platform loader; a failed load is tried again next time. */
export function loadMushafFont(port: MushafFontPort): Promise<void> {
  const known = loads.get(port);
  if (known) return known;
  const face = { family: MUSHAF_FONT_FAMILY, path: MUSHAF_FONT_PATH, ttf: MUSHAF_FONT_TTF_PATH };
  const loading = port.load(face);
  loads.set(port, loading);
  loading.catch(() => loads.delete(port));
  return loading;
}
