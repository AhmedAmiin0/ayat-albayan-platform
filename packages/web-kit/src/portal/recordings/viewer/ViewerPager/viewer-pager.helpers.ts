import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { GoTo } from './ViewerPager.types';

export const V = t.familyFiles;

/** A pager button's handler; no neighbour past either end, so nothing opens. */
export const goTo =
  ({ onGo, file }: GoTo) =>
  () =>
    file && onGo(file);
