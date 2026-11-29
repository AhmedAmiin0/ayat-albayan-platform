import type { BroughtByInput } from '@ab/shared';
import { broughtAtOf } from '@/features/people/assistants/students/brought-at';
import type { BulkChoice, ChoiceKind } from './BulkDialog.types';

export const REMOVE_CHOICE = '__remove';

const NOT_AN_ASSISTANT: Readonly<Partial<Record<string, ChoiceKind>>> = {
  '': 'none',
  [REMOVE_CHOICE]: 'remove',
};

export const choiceKind = (choice: string): ChoiceKind => NOT_AN_ASSISTANT[choice] ?? 'assign';

/** A removal clears the sales attribution, so it carries no date. */
export function bulkPayload({ ids, choice, day }: BulkChoice): BroughtByInput {
  const studentIds = [...ids];
  return choiceKind(choice) === 'remove'
    ? { studentIds, assistantId: null }
    : { studentIds, assistantId: choice, ...broughtAtOf(day) };
}
