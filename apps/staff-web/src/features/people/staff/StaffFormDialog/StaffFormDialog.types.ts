import type { ComponentType, ReactNode } from 'react';
import type { FormMessages } from '@ab/client-core';

interface Attempts {
  isSubmitting: boolean;
  submissionAttempts: number;
}

/** The part of a form's store that says how sending goes. */
interface AttemptStore {
  get: () => Attempts;
  subscribe: (listener: (state: Attempts) => void) => { unsubscribe: () => void };
}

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
