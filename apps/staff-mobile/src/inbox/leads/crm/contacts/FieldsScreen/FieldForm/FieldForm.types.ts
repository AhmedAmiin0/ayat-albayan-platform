import type { useFieldDraft } from '@/inbox/leads/crm/contacts/FieldsScreen/use-field-draft';

export interface FieldFormProps {
  draft: ReturnType<typeof useFieldDraft>;
  onSave: () => void;
  busy: boolean;
  error: string | null;
}
