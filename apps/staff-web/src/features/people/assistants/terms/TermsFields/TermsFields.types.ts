import type { TermsErrors, TermsForm } from '@/features/people/assistants/terms/terms-form';

export interface TermsFieldsProps {
  form: TermsForm;
  errors: TermsErrors;
  set: (patch: Partial<TermsForm>) => void;
  /** The earliest start day of each part (a new part: today; a saved one: its day). */
  mins?: { salary: string; commission: string };
}
