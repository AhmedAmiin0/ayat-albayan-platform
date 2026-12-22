import type { CrmImport, CrmInboxPerson, CrmTag } from '@ab/shared';
import type { ImportChoices } from '@/features/messaging/contacts/import/ImportPage/ImportPage.types';

export interface ReviewStepProps {
  imp: CrmImport;
  tags: readonly CrmTag[];
  people: readonly CrmInboxPerson[];
  me: string | null;
  choices: ImportChoices;
  onChange: (patch: Partial<ImportChoices>) => void;
  onBack: () => void;
  onRun: () => void;
  busy: boolean;
  /** The preview's or the run's failure in words. */
  error: string | null;
}
