import type { StaleWrite } from '@ab/client-core';
import type { StaffCandidate, StaffImport, StaffImportResult } from '@ab/shared';
import { staffWrites } from '@/features/people/staff/api';
import { candidateKey, choicesOf, withMark } from '@/features/people/staff/records/candidates';
import type { ImportAsk, ImportOutcome } from './ExistingDialog.types';

const bodyOf = (people: readonly StaffCandidate[]): StaffImport => ({
  people: people.map(({ teacher_id, profile_id }) => ({
    teacher_id: teacher_id ?? undefined,
    profile_id: profile_id ?? undefined,
  })),
});

/** The import asked with the list itself, so that its answer names the people as it did. */
export const importPeople: StaleWrite<ImportAsk, StaffImportResult> = {
  ...staffWrites.importPeople,
  mutationFn: ({ chosen }) => staffWrites.importPeople.mutationFn(bodyOf(chosen)),
};

/** Not those who left, whose login is off, or who may have a file under their name already. */
const startsChosen = ({ active, same_name_file }: StaffCandidate): boolean =>
  active && !same_name_file;

/**
 * Who is chosen, from the boxes that stand the other way than they started: whoever does not start
 * chosen is filed only when chosen by name.
 */
export function choiceOf(people: readonly StaffCandidate[], pressed: readonly string[]) {
  const isChosen = (one: StaffCandidate) =>
    startsChosen(one) !== pressed.includes(candidateKey(one));
  const first = people.filter(startsChosen);
  const others = pressed.filter((key) => !first.some((one) => candidateKey(one) === key));
  const isAll = first.every(isChosen);
  return {
    chosen: people.filter(isChosen),
    isAll,
    /** What «all» presses: those alone who start chosen, whatever was chosen among the others. */
    pressedByAll: isAll ? [...others, ...first.map(candidateKey)] : others,
    hasFirst: first.length > 0,
    hasOthers: first.length < people.length,
  };
}

export function outcomeOf(
  { added, skipped }: StaffImportResult,
  { shown }: ImportAsk,
): ImportOutcome {
  const names = new Map(
    choicesOf(shown).map((one) => [candidateKey(one.person), withMark(one.person.name, one)]),
  );
  return {
    added: added.length,
    skipped: skipped.map((one) => {
      const key = candidateKey(one);
      return { key, name: names.get(key) ?? '', reason: one.reason };
    }),
  };
}
