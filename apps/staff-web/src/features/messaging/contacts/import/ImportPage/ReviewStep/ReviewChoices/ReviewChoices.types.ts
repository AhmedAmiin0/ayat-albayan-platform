import type { ImportChoices } from '@/features/messaging/contacts/import/ImportPage/ImportPage.types';

type Options = readonly { value: string; label: string }[];

export interface ReviewChoicesProps {
  choices: ImportChoices;
  tagOptions: Options;
  ownerOptions: Options;
  /** tags.manage: a new tag may be typed. */
  canNewTag: boolean;
  onTag: (tagId: string) => void;
  onNewTag: (name: string) => void;
  onOwner: (owner: string) => void;
}
