import type { MushafWordView } from '@ab/client-core/mushaf';
import type { WordKey } from '@ab/shared';
import { wordParts } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_LOOK, SHADED_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';

const BASE =
  'cursor-pointer rounded-sm border-b-2 border-transparent px-0.5 transition-colors ' +
  'motion-reduce:transition-none disabled:cursor-default';

const present = (part: string | null): part is string => part !== null;

/** The pointer's name shown above the word. */
export const pointerTag = (view: MushafWordView): string | null =>
  view.pointer === null ? null : t.mushaf.pointer[view.pointer];

/** The word and its verse, then its mark, its shading and who points at it. */
export function wordLabel(view: MushafWordView, at: { word: WordKey; text: string }): string {
  const where = t.mushaf.word
    .replace('{word}', at.text)
    .replace('{ayah}', mushafNumber(wordParts(at.word)[1]));
  const mark = view.mark === null ? null : t.mushaf.kinds[view.mark];
  const shaded = view.shaded ? t.mushaf.shaded : null;
  return [where, mark, shaded, pointerTag(view)].filter(present).join('، ');
}

export const wordClass = (view: MushafWordView): string =>
  cn(
    BASE,
    view.shaded && SHADED_LOOK,
    view.mark && MARK_LOOK[view.mark],
    view.pointer && 'ring-2 ring-lapis',
  );
