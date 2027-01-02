import type { FormMessages } from '@ab/client-core';

export interface ConfirmDialogProps {
  title: string;
  /** What a yes does, in plain words. */
  text: string;
  /** What it is about, as it is stored now. */
  detail?: string | null;
  yes: string;
  /** What a yes takes away cannot be had again. */
  danger?: boolean;
  onYes: () => void;
  onClose: () => void;
  /** The write behind the yes. */
  write: { isPending: boolean; error: Error | null };
  /** Texts of its own for what the server refuses, by code. */
  messages?: FormMessages;
}
