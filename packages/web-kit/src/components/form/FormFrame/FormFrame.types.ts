import type { ReactNode } from 'react';
import type { ButtonProps } from '@ab/web-kit/components/ui/form/Button';
import type { FormMessages } from '@ab/client-core';

export interface FormFrameProps {
  /** With none, the frame draws no button: a FormSubmit naming its `id` sends it from outside. */
  submitLabel?: string;
  id?: string;
  /** The label while the send is pending (default: submitLabel). */
  busyLabel?: string;
  messages?: FormMessages;
  /** Off while every value is still its default: nothing to save yet. */
  changesOnly?: boolean;
  /** Off while the form says it cannot be sent yet (a rule it shows as the user types). */
  blocked?: boolean;
  variant?: ButtonProps['variant'];
  /** The form's accessible name. */
  label?: string;
  /** Other buttons of the form (back, cancel), drawn in one row after the submit button. */
  actions?: ReactNode;
  children: ReactNode;
}

export type FormFrameState = Omit<
  FormFrameProps,
  'variant' | 'label' | 'actions' | 'children' | 'id'
>;

/** The part of a submit event the frame uses. */
export interface SubmitLike {
  preventDefault: () => void;
  stopPropagation: () => void;
}

/** One frame the showcase draws. */
export interface FrameCase {
  name: string;
  changesOnly: boolean;
  send: () => Promise<unknown>;
  /** Draws a back action beside the save. */
  withBack?: boolean;
}
