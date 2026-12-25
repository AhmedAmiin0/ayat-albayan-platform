import type { FlatStrings } from '../strings';
import type { BrandNames } from './brand-slots.types';

const SLOT = /\{([A-Za-z]+)\}/g;

/**
 * The texts with the academy's names in their slots. One pass, so a name that looks like a slot is
 * not filled again; every other `{slot}` stays for the code that fills it later.
 */
export function fillBrandSlots(texts: FlatStrings, names: BrandNames): FlatStrings {
  const values = new Map<string, string>(Object.entries(names));
  const fill = (text: string): string =>
    text.replace(SLOT, (token, slot: string) => values.get(slot) ?? token);
  return Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, fill(text)]));
}
