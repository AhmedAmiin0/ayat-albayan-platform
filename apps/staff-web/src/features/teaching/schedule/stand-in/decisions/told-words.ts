import { familyNotice, unheardLine } from '@ab/client-core';
import { weekdayDayMonth } from '@ab/time';
import { locale, t, viewerZone } from '@ab/web-kit';
import type { RowState } from './decisions.types';

const S = t.hr.standIn;

/** A stand-in's lesson goes back to its own teacher, whether proposed or chosen by name. */
function isGivenBack({ row, person }: RowState): boolean {
  const regular = row.lesson.regular_teacher?.id;
  return person?.is_regular ?? (regular !== undefined && regular === person?.id);
}

const isMissing = ({ choice, row, person }: RowState): boolean =>
  choice === 'stand_in' && (row.asked_time !== null || person === null);

/** Of a teacher without an account; null while nobody hears anyway, or everybody does. */
function unheardText(state: RowState): string | null {
  const { row, choice, person } = state;
  if (row.started || isMissing(state)) return null;
  const teacher = { name: '', ...person, is_regular: isGivenBack(state) };
  const separator = t.common.listSeparator;
  return unheardLine({ row, choice, teacher, words: S.noAccount, separator });
}

/** What differs from the words of the choice itself; the first that holds. */
const SPECIAL: readonly [(state: RowState) => boolean, string][] = [
  [({ choice, row }) => choice === 'keep' && row.started, S.web.started.toldKeep],
  [({ choice, row }) => choice === 'cancel' && row.started, S.toldStartedCancel],
  [({ choice, row }) => choice === 'stand_in' && row.asked_time !== null, S.web.missing.answer],
  [({ choice, person }) => choice === 'stand_in' && person === null, S.web.missing.person],
  [(state) => state.choice === 'stand_in' && isGivenBack(state), S.toldGivenBack],
];

/** Who is told, or what the choice still needs: a row that is not sent tells nobody. */
export function toldText(state: RowState): string | null {
  const unheard = unheardText(state);
  if (unheard !== null) return unheard;
  const special = SPECIAL.find(([holds]) => holds(state))?.[1];
  return special ?? (state.choice && S.told[state.choice]);
}

const day = (at: Date, tz: string): string => weekdayDayMonth(at, { tz, locale });

/** What the family will read of a stand-in; in a lesson of several, each only its own children. */
export function familyReadsText(state: RowState): string | null {
  const { row, person, decision } = state;
  if (person === null || decision?.choice !== 'stand_in') return null;
  const teacher = { name: person.name, is_regular: isGivenBack(state) };
  const text = familyNotice({ row, teacher, words: S, day, viewerTz: viewerZone() });
  const template = row.lesson.students.length > 1 ? S.familyReadsEach : S.web.familyReads;
  return template.replace('{text}', text);
}
