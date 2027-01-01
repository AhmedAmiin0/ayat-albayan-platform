import { familyNotice, unheardLine } from '@ab/client-core';
import type { LeaveChoice } from '@ab/shared';
import { slotDayLabel, t } from '@ab/mobile-kit';
import type { ToldAsk, ToldWords } from './told-words.types';

const S = t.hr.standIn;
const M = t.hr.phone.lessons;

/** Nobody hears of a lesson whose hour has come (docs/83 §5.8). */
const STARTED: Readonly<Record<LeaveChoice, string>> = {
  ...S.told,
  cancel: S.toldStartedCancel,
  keep: M.startedKeep,
};

const NOBODY = { name: '', is_regular: false };

/** Of a teacher without an account; once the hour has come nobody hears anyway. */
const unheardOf = ({ row, choice, teacher }: ToldAsk): string | null => {
  if (row.started || (choice === 'stand_in' && teacher === null)) return null;
  const separator = t.common.listSeparator;
  return unheardLine({ row, choice, teacher: teacher ?? NOBODY, words: S.noAccount, separator });
};

const lineOf = (ask: ToldAsk): string => {
  const { row, choice, teacher } = ask;
  const line = (row.started ? STARTED : S.told)[choice];
  return unheardOf(ask) ?? (teacher?.is_regular === true ? S.toldGivenBack : line);
};

function familyWords({ row, teacher, viewerTz }: ToldAsk): string | null {
  if (teacher === null) return null;
  const text = familyNotice({ row, teacher, words: S, day: slotDayLabel, viewerTz });
  return row.students.length > 1 ? S.familyReadsEach.replace('{text}', text) : text;
}

/** Who is told of a choice, and the very words of the family's message for a stand-in. */
export function toldWords(ask: ToldAsk): ToldWords {
  const holder = { ...ask, teacher: ask.choice === 'stand_in' ? ask.teacher : null };
  return { line: lineOf(holder), family: familyWords(holder) };
}
