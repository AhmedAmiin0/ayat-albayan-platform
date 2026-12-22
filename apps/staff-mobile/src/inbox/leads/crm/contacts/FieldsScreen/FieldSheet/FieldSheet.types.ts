import type { FieldFormProps } from '@/inbox/leads/crm/contacts/FieldsScreen/FieldForm/FieldForm.types';

export interface FieldSheetProps {
  open: boolean;
  onClose: () => void;
  form: FieldFormProps;
}
