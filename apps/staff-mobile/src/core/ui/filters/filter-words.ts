import { counted } from '@ab/core';
import { t } from '@ab/mobile-kit';

const F = t.mobile.filters;

/** Three narrowing bars, drawn by the kit's line icon. */
export const FILTER_GLYPH = 'M4 7h16M7 12h10M10 17h4';

/** The filter button's spoken name: how many filters are off their default, when any. */
export const filterButtonLabel = (count: number): string =>
  count === 0 ? F.button : `${F.button}، ${counted(F.active, count)}`;

/** The spoken name of a chip's clear: which filter it removes. */
export const clearChipLabel = (name: string): string => F.remove.replace('{name}', name);
