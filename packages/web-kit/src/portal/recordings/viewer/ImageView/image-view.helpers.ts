import { ZOOM } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';

export const V = t.familyFiles;

/** The stage's inner height (58dvh less its padding) times the zoom; whole within it at 100 %. */
export const sized = (zoom: number) => ({
  height: `calc((58dvh - 1.5rem) * ${zoom / 100})`,
  maxWidth: zoom > ZOOM.start ? 'none' : '100%',
});
