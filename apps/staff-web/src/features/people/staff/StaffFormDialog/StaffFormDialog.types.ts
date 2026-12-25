import type { ComponentType, ReactNode } from 'react';
import type { FormMessages } from '@ab/client-core';
import type { AttemptStore } from '@/features/people/staff/focus';

/** What useAppForm returns, as far as the dialog draws it. */
export interface DialogForm {
  store: AttemptStore;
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
