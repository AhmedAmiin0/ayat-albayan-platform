import { counted } from '@ab/core';
import { conflictSchema, type PlacePreview, type PlaceScope } from '@ab/schedule';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../../core/http';
import type {
  PlaceChoice,
  PlaceErrorTexts,
  PlaceLine,
  PlaceLines,
  PlaceStudent,
  PlaceWords,
} from './student-place.types';

type Day = (date: string) => string;
interface Asked {
  scope: PlaceScope;
  student: Pick<PlaceStudent, 'on_lesson'> | null;
}
interface Covered {
  canRepeat: boolean;
  scope: PlaceScope;
  lessons: number;
}

/** On the weekly rule, and not on the lesson that is open. */
const isAway = (student: Pick<PlaceStudent, 'on_lesson'> | null): boolean =>
  student?.on_lesson === false;
const ruleOnly = (lessons: number): Covered => ({ canRepeat: false, scope: 'remaining', lessons });

/**
 * The lessons a choice covers. Without a running weekly rule there is only this one; a student who
 * is on the weekly rule but not on this lesson can only leave the rest.
 */
export function coveredBy(preview: PlacePreview | undefined, asked: Asked): Covered {
  const remaining = preview?.remaining ?? null;
  const away = isAway(asked.student);
  if (remaining === null) return { canRepeat: false, scope: 'one', lessons: away ? 0 : 1 };
  if (away) return ruleOnly(remaining);
  return { canRepeat: true, scope: asked.scope, lessons: { one: 1, remaining }[asked.scope] };
}

/** The package of the added student against the lessons picked and the ones booked already. */
function moneyLine(words: PlaceWords, { place, preview }: PlaceChoice): PlaceLine {
  const held = preview.package;
  if (!held) return { text: words.packageNone, warns: true };
  const left = Math.max(0, held.lessons_left);
  const booked = held.booked[place.scope];
  const warns = left - booked < place.lessons;
  const text = (warns ? words.packageShort : words.packageLeft)
    .replace('{left}', String(left))
    .replace('{booked}', String(booked));
  return { text, warns };
}

const coverLine = (words: PlaceWords, { lessons }: PlaceChoice['place']): string =>
  lessons === 0 ? words.onRuleOnly : `${counted(words.total, lessons)}${words.later}`;

/** The first lesson picked lies before the package's first day: it will not count on it. */
function earlyLine(words: PlaceWords, { package: held }: PlacePreview, day: Day): string | null {
  return held?.early ? words.packageEarly.replace('{date}', day(held.starts_on)) : null;
}

/** What saving means for the added student's family, and for the one that was there. */
function addedLines(words: PlaceWords, choice: PlaceChoice, day: Day) {
  const { place, preview } = choice;
  return {
    ...(place.counted
      ? { money: moneyLine(words, choice), early: earlyLine(words, preview, day) }
      : { money: null, early: null }),
    notes: [words.sharedLimits, ...(preview.has_files[place.scope] ? [words.filesSeen] : [])],
    told: preview.family_told ? words.told : words.notTold,
  };
}

/** Why the student stays on the weekly rule; null: nothing holds them. */
function staysLine(
  words: PlaceWords,
  preview: PlacePreview,
  student: PlaceChoice['student'],
): string | null {
  const isStuck = isAway(student) && preview.remaining === null;
  const owner = isStuck ? words.ownerOnRule : words.ownerStays;
  if (preview.owner) return owner.replaceAll('{name}', student.name);
  return isStuck ? words.ruleOver.replaceAll('{name}', student.name) : null;
}

const LEAVES = { money: null, early: null, notes: [] } as const;

export function placeLines(words: PlaceWords, choice: PlaceChoice, day: Day): PlaceLines {
  const { action, place, preview, student } = choice;
  return {
    cover: place.scope === 'remaining' ? coverLine(words, place) : null,
    owner: action === 'remove' ? staysLine(words, preview, student) : null,
    ...(action === 'add'
      ? addedLines(words, choice, day)
      : { ...LEAVES, told: words.removeNotTold }),
  };
}

const clashBody = z.object({
  code: z.literal('student_clash'),
  conflicts: z.array(conflictSchema).min(1),
});
const aloneBody = z.object({ code: z.literal('last_student'), startsAt: z.string() });

const bodyOf = (error: unknown): unknown => (error instanceof ApiError ? error.body : undefined);

/** «This lesson only» helps when a later lesson clashes, never when this one does. */
function clashText(error: unknown, { words, when, lessonAt, scope }: PlaceErrorTexts) {
  const at = clashBody.safeParse(bodyOf(error)).data?.conflicts[0]?.startsAt;
  if (at === undefined) return undefined;
  const isLater = scope === 'remaining' && Date.parse(at) !== Date.parse(lessonAt);
  return (isLater ? words.clashRest : words.clashAt).replace('{when}', when(at));
}

/** The lesson to cancel first. */
function aloneText(error: unknown, { words, when }: PlaceErrorTexts): string | undefined {
  const at = aloneBody.safeParse(bodyOf(error)).data?.startsAt;
  return at === undefined ? undefined : words.aloneAt.replace('{when}', when(at));
}

export function placeErrorText(error: unknown, texts: PlaceErrorTexts): string {
  return (
    clashText(error, texts) ??
    aloneText(error, texts) ??
    texts.words.error[apiErrorCode(error) ?? ''] ??
    texts.fallback
  );
}
