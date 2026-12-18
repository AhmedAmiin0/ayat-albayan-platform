import type { CrmInboxPerson } from '@ab/shared';

export interface MentionSheetProps {
  open: boolean;
  people: readonly CrmInboxPerson[];
  onPick: (person: CrmInboxPerson) => void;
  onClose: () => void;
}
