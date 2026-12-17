import type { KeyboardEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';

export const a = t.studentChannel.actions;

/** Esc closes the edit box only, never the panel around the chat (its draft stays too). */
export function cancelOnEscape(e: KeyboardEvent, onCancel: () => void): void {
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  onCancel();
}
