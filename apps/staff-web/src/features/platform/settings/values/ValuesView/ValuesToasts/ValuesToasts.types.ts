import type { SavedNote } from '@/features/platform/settings/values/hooks/use-values-controller';

export interface ValuesToastsProps {
  note: SavedNote | null;
  onDismiss: () => void;
  onUndo: (note: SavedNote) => void;
  customNote: string | null;
  onDismissCustom: () => void;
}
