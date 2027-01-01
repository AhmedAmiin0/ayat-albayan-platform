import { mushafWordLabel, type MushafWordView, type WordLabelWords } from '@ab/client-core/mushaf';
import type { WordKey } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_LOOK, SHADED_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';

const BASE =
  'cursor-pointer rounded-sm border-b-2 border-transparent px-0.5 transition-colors ' +
  'motion-reduce:transition-none disabled:cursor-default';

type PointerNames = WordLabelWords['pointer'];

/** The pointer's name shown above the word. */
export const pointerTag = (view: MushafWordView, names: PointerNames): string | null =>
  view.pointer === null ? null : names[view.pointer];

interface LabelAt {
  word: WordKey;
  text: string;
  /** How the room calls who points. */
  pointer: PointerNames;
}

/** The word and its verse, then its mark, its shading and who points at it. */
export const wordLabel = (view: MushafWordView, { pointer, ...at }: LabelAt): string =>
  mushafWordLabel(view, at, { ...t.mushaf, pointer, number: mushafNumber });

export const wordClass = (view: MushafWordView): string =>
  cn(
    BASE,
    view.shaded && SHADED_LOOK,
    view.mark && MARK_LOOK[view.mark],
    view.pointer && 'ring-2 ring-lapis',
  );
