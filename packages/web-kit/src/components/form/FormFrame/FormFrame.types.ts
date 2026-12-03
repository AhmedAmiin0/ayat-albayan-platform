import type { ReactNode } from 'react';
import type { ButtonProps } from '@ab/web-kit/components/ui/form/Button';
import type { FormMessages } from '@ab/web-kit/lib/form/route-form.types';

export interface FormFrameProps {
  submitLabel: string;
  /** The label while the send is pending (default: submitLabel). */
  busyLabel?: string;
  messages?: FormMessages;
  /** Off while every value is still its default: nothing to save yet. */
  changesOnly?: boolean;
  variant?: ButtonProps['variant'];
  children: ReactNode;
}

export interface FormFrameState {
  changesOnly: boolean | undefined;
  messages: FormMessages | undefined;
}

/** The part of a submit event the frame uses. */
export interface SubmitLike {
  preventDefault: () => void;
}
