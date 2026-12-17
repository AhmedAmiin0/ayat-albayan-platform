import type { WordKey } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import type { MushafLastMark, MushafWordView } from '../model';
import { wordTextOf } from '../pages';
import type { WatchWords, WordLabelWords } from './view.types';

const present = (part: string | null): part is string => part !== null;

/** The word and its verse, then its mark, its shading and who points at it. */
export function mushafWordLabel(
  view: MushafWordView,
  at: { word: WordKey; text: string },
  words: WordLabelWords,
): string {
  const where = words.word
    .replace('{word}', at.text)
    .replace('{ayah}', words.number(wordParts(at.word)[1]));
  const mark = view.mark === null ? null : words.kinds[view.mark];
  const shaded = view.shaded ? words.shaded : null;
  const pointer = view.pointer === null ? null : words.pointer[view.pointer];
  return [where, mark, shaded, pointer].filter(present).join(words.comma);
}

/** The teacher's latest mark said for the guardian; empty before the first one. */
export function lastMarkLine(
  last: MushafLastMark | null,
  ctx: { page: MushafPage | undefined; words: WatchWords },
): string {
  if (last === null) return '';
  const name = wordTextOf(ctx.page, last.w) ?? ctx.words.place(last.w);
  return ctx.words.status.replace('{kind}', ctx.words.kinds[last.k]).replace('{word}', name);
}
