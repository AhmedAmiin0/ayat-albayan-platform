import type { CrmField, CrmImport } from '@ab/shared';
import type { ImportChoices } from '@/features/messaging/contacts/import/ImportPage/ImportPage.types';

export interface MapStepProps {
  imp: CrmImport;
  fields: readonly CrmField[];
  choices: ImportChoices;
  onChange: (patch: Partial<ImportChoices>) => void;
  onBack: () => void;
  onNext: () => void;
  busy: boolean;
  /** The preview's failure in words: shown here, as step 2 stays open. */
  error: string | null;
}
