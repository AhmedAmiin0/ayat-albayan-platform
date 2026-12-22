import type { TagFormProps } from '@/inbox/leads/crm/contacts/TagsScreen/TagForm/TagForm.types';

export interface TagSheetProps {
  open: boolean;
  onClose: () => void;
  form: TagFormProps;
}
