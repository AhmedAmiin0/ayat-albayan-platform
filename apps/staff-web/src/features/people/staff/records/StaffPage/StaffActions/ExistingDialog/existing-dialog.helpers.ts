import type { StaffCandidate, StaffImport, StaffImportResult } from '@ab/shared';
import { candidateKey } from '@/features/people/staff/records/StaffPage/StaffActions/candidates';
import type { ImportOutcome } from './ExistingDialog.types';

export const importBody = (people: readonly StaffCandidate[]): StaffImport => ({
  people: people.map(({ teacher_id, profile_id }) => ({
    teacher_id: teacher_id ?? undefined,
    profile_id: profile_id ?? undefined,
  })),
});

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
