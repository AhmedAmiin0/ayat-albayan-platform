import type { ComponentType, ReactNode } from 'react';
import type { FormMessages } from '@ab/client-core';

/** What useAppForm returns, as far as the dialog draws it. */
export interface DialogForm {
  AppForm: ComponentType<{ children?: ReactNode }>;
  FormFrame: ComponentType<{ id: string; messages?: FormMessages; children: ReactNode }>;
  FormSubmit: ComponentType<{ form: string; label: string; busyLabel?: string }>;
}

export interface StaffFormDialogProps {
  form: DialogForm;
  title: string;
  description?: string;
  submitLabel?: string;
  /** The form's texts beside those of the staff module. */
  messages?: FormMessages;
  onClose: () => void;
  children: ReactNode;
}
