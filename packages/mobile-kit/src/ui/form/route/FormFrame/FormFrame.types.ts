import type { ReactNode } from 'react';
import type { ButtonVariant } from '../../../primitives/Button';
import type { FormMessages } from '../route-form.types';

export interface FormFrameProps {
  submitLabel: string;
  /** The label while the send is pending (default: submitLabel). */
  busyLabel?: string;
  messages?: FormMessages;
  /** Off while every value is still its default: nothing to save yet. */
  changesOnly?: boolean;
  variant?: ButtonVariant;
  /** The button's spoken name when its label repeats down the screen. */
  accessibilityLabel?: string;
  children: ReactNode;
}

export interface FormFrameState {
  changesOnly: boolean | undefined;
  messages: FormMessages | undefined;
}
