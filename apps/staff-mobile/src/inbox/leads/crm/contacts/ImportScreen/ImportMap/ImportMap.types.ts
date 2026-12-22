import type { CrmImport } from '@ab/shared';
import type { ImportChoices } from '@/inbox/leads/crm/contacts/ImportScreen/ImportScreen.types';

export interface ImportMapProps {
  job: CrmImport;
  choices: ImportChoices;
  onChange: (next: ImportChoices) => void;
  onNext: () => void;
  onBack: () => void;
  busy: boolean;
}
