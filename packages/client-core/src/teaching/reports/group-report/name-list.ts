import { counted } from '@ab/core';
import { fillSlots } from '../v2-text';
import type { NameForms, NameWords } from './step-text.types';

/** One name alone, two joined by «and», more as a list. */
export function nameList(names: readonly string[], { pair, separator }: NameWords): string {
  const [first = '', second = ''] = names;
  return names.length === 2 ? fillSlots(pair, { first, second }) : names.join(separator);
}

/** The form of `words` for this many names, with the names in it; '' for nobody. */
export const namesLine = (
  forms: NameForms,
  names: readonly string[],
  words: NameWords,
): string =>
  names.length > 0
    ? fillSlots(counted(forms, names.length), { names: nameList(names, words) })
    : '';
