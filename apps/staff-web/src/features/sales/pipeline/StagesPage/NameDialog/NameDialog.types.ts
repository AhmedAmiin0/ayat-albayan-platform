import type { NameEdit } from '@/features/sales/pipeline/StagesPage/StagesPage.types';

export interface NameDialogProps {
  edit: NameEdit;
  /** The save landed: the page closes this dialog if it is still the one open. */
  onSaved: () => void;
  /** A refused save in words: the page says it when this dialog was closed meanwhile. */
  onFailed: (text: string) => void;
  onClose: () => void;
}
