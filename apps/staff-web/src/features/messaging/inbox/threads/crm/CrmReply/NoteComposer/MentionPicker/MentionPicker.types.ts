import type { CrmInboxPerson } from '@ab/shared';

export interface MentionPickerProps {
  people: readonly CrmInboxPerson[];
  onPick: (person: CrmInboxPerson) => void;
}
