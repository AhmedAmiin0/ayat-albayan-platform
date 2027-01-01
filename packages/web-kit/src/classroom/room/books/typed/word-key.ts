import { verseHalf, verseNumber, wordIndex, type WordLocator } from '@ab/shared';
import { z } from 'zod';

/** A typed word's name on the page (its data-at): verse, half and word. */
export const wordKeyOf = ({ n, h, w }: WordLocator): string => `${n}:${h}:${w}`;

const part = z.coerce.number();
const keyed = z.tuple([part.pipe(verseNumber), part.pipe(verseHalf), part.pipe(wordIndex)]);

export function locatorOf(key: string): WordLocator {
  const [n, h, w] = keyed.parse(key.split(':'));
  return { n, h, w };
}
