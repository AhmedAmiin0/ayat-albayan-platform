import { conflictSchema, type PlacePreview, type PlaceScope } from '@ab/schedule';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../../core/http';
import type { PlaceErrorTexts, PlaceLine, PlaceTold, PlaceWords } from './student-place.types';

/** The lessons a choice covers; without a running weekly rule there is only this one. */
export function coveredBy(
  preview: PlacePreview | undefined,
  asked: PlaceScope,
): { canRepeat: boolean; scope: PlaceScope; lessons: number } {
  const remaining = preview?.remaining ?? null;
  if (remaining === null) return { canRepeat: false, scope: 'one', lessons: 1 };
  return { canRepeat: true, scope: asked, lessons: asked === 'one' ? 1 : remaining };
}

/** The package of the added student against the lessons picked. */
export function placeMoney(
  words: PlaceWords,
  held: PlacePreview['package'],
  lessons: number,
): PlaceLine {
  if (!held) return { text: words.packageNone, warns: true };
  const left = Math.max(0, held.lessons_left);
  const warns = left < lessons;
  const text = (warns ? words.packageShort : words.packageLeft)
    .replace('{left}', String(left))
    .replace('{total}', String(held.lessons_total));
  return { text, warns };
}

export function placeTold(words: PlaceWords, { action, isTold }: PlaceTold): string {
  if (action === 'remove') return words.removeNotTold;
  return isTold ? words.told : words.notTold;
}

const clashBody = z.object({
  code: z.literal('student_clash'),
  conflicts: z.array(conflictSchema).min(1),
});

/** The first clash's time, when the answer names one. */
function clashAt(error: unknown): string | undefined {
  const parsed = clashBody.safeParse(error instanceof ApiError ? error.body : undefined);
  return parsed.data?.conflicts[0]?.startsAt;
}

export function placeErrorText(error: unknown, texts: PlaceErrorTexts): string {
  const at = clashAt(error);
  if (at !== undefined) return texts.words.clashAt.replace('{when}', texts.when(at));
  return texts.words.error[apiErrorCode(error) ?? ''] ?? texts.fallback;
}
