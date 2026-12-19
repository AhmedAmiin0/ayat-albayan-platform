import type { CrmInboxPerson } from '@ab/shared';
import type { MentionPickerProps } from './MentionPicker.types';

/** A colleague chosen from the team list, never a typed name. */
export function pickPerson(id: string, { people, onPick }: MentionPickerProps): void {
  const person: CrmInboxPerson | undefined = people.find((p) => p.id === id);
  if (person) onPick(person);
}
