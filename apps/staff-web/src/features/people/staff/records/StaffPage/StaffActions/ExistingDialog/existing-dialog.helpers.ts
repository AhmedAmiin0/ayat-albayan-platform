import type { StaleWrite } from '@ab/client-core';
import type { StaffCandidate, StaffImport, StaffImportResult } from '@ab/shared';
import { staffWrites } from '@/features/people/staff/api';
import { candidateKey } from '@/features/people/staff/records/StaffPage/StaffActions/candidates';
import type { ImportOutcome } from './ExistingDialog.types';

const bodyOf = (people: readonly StaffCandidate[]): StaffImport => ({
  people: people.map(({ teacher_id, profile_id }) => ({
    teacher_id: teacher_id ?? undefined,
    profile_id: profile_id ?? undefined,
  })),
});

/** The import asked with the people themselves, so that its answer can name them. */
export const importPeople: StaleWrite<readonly StaffCandidate[], StaffImportResult> = {
  ...staffWrites.importPeople,
  mutationFn: (people) => staffWrites.importPeople.mutationFn(bodyOf(people)),
};

/**
 * Who is chosen, from the boxes that stand the other way than they started: those who work here
 * start chosen; those who left, or whose login is off, are filed only when chosen by name.
 */
export function choiceOf(people: readonly StaffCandidate[], pressed: readonly string[]) {
  const isChosen = (one: StaffCandidate) => one.active !== pressed.includes(candidateKey(one));
  const active = people.filter((one) => one.active);
  const others = pressed.filter((key) => !active.some((one) => candidateKey(one) === key));
  const isAll = active.every(isChosen);
  return {
    chosen: people.filter(isChosen),
    isAll,
    /** What «all» presses: the active ones only, whatever was chosen among the others. */
    pressedByAll: isAll ? [...others, ...active.map(candidateKey)] : others,
    hasActive: active.length > 0,
    hasOthers: active.length < people.length,
  };
}

export function outcomeOf(
  { added, skipped }: StaffImportResult,
  people: readonly StaffCandidate[],
): ImportOutcome {
  const names = new Map(people.map((one) => [candidateKey(one), one.name]));
  return {
    added: added.length,
    skipped: skipped.map((one) => {
      const key = candidateKey(one);
      return { key, name: names.get(key) ?? '', reason: one.reason };
    }),
  };
}
