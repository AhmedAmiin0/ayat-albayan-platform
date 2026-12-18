import type { GrowingFieldProps } from '@ab/web-kit';
import type { ReactNode, RefObject } from 'react';

export interface ComposerSend {
  disabled: boolean;
  busy: boolean;
  /** The send button's name; the send word unless the composer saves instead (an internal note). */
  label?: string;
}

export interface ComposerBoxProps {
  /** The text box's props; its text is always controlled. */
  field: Omit<GrowingFieldProps, 'ref' | 'value'> & { value: string };
  /** Focus returns here (a send, the reply and edit strips) and the emoji goes in at its caret. */
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  onText: (next: string) => void;
  /** The chat's own tools after the emoji: template toggle, paperclip, quote, saved replies. */
  tools: ReactNode;
  send: ComposerSend;
  /** The form the full-screen editor's send button submits. */
  formId: string;
  invalid: boolean;
}

export interface ComposerBoxView {
  tools: RefObject<HTMLDivElement | null>;
  emoji: boolean;
  toggleEmoji: () => void;
  closeEmoji: () => void;
  addEmoji: (emoji: string) => void;
  full: boolean;
  openFull: () => void;
  closeFull: () => void;
}
