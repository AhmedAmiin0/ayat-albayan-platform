import type { FormMessages } from '@ab/client-core';
import type { ComponentType, ReactNode } from 'react';

export interface FormDialogProps {
  title: string;
  description?: string;
  /** The form's own `form.FormSubmit` and `form.FormFrame`, inside its `form.AppForm`. */
  Submit: ComponentType<{ form: string; label: string; busyLabel?: string }>;
  Frame: ComponentType<{ id: string; messages?: FormMessages; children: ReactNode }>;
  formId: string;
  submitLabel: string;
  messages: FormMessages;
  onClose: () => void;
  /** sheet: one short editor; aside (default): a form with several fields. */
  layout?: 'sheet' | 'aside';
  children: ReactNode;
}
