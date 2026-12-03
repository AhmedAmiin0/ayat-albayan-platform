import type { ReactNode } from 'react';
import type { ButtonProps } from '@ab/web-kit/components/ui/form/Button';
import type { FormMessages } from '@ab/client-core';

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

export type FormFrameState = Omit<FormFrameProps, 'variant' | 'children'>;

/** The part of a submit event the frame uses. */
export interface SubmitLike {
  preventDefault: () => void;
}

/** One frame the showcase draws. */
export interface FrameCase {
  name: string;
  changesOnly: boolean;
  send: () => Promise<unknown>;
}
