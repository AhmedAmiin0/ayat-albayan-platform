import { counted } from '@ab/core';
import { t } from '@ab/mobile-kit';

const F = t.mobile.filters;

/** The filter button's spoken name: how many filters are off their default, when any. */
export const filterButtonLabel = (count: number): string =>
  count === 0 ? F.button : `${F.button}، ${counted(F.active, count)}`;

/** The spoken name of a chip's clear: which filter it removes. */
export const clearChipLabel = (name: string): string => F.remove.replace('{name}', name);
