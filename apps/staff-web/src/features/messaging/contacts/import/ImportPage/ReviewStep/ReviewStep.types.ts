import type { CrmImport, CrmInboxPerson, CrmTag } from '@ab/shared';
import type { ImportChoices } from '@/features/messaging/contacts/import/ImportPage/ImportPage.types';

export interface ReviewStepProps {
  imp: CrmImport;
  tags: readonly CrmTag[];
  people: readonly CrmInboxPerson[];
  me: string | null;
  /** tags.manage: a new tag may be typed. */
  canNewTag: boolean;
  choices: ImportChoices;
  onChange: (patch: Partial<ImportChoices>) => void;
  onBack: () => void;
  onRun: () => void;
  busy: boolean;
  error: unknown;
}
