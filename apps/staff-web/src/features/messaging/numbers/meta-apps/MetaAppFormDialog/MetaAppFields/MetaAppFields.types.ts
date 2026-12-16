import type { FormMessages } from '@ab/client-core';
import type { useMetaAppFormDialog } from '@/features/messaging/numbers/meta-apps/MetaAppFormDialog/use-meta-app-form-dialog';

export interface MetaAppFieldsProps {
  form: ReturnType<typeof useMetaAppFormDialog>['form'];
  messages: FormMessages;
}
