import type { NumberView } from '@ab/shared';
import type { NumberPatch } from '@/features/messaging/numbers/card/NumberActions/NumberActions.types';

export interface NumberButtonsProps {
  view: NumberView;
  pending: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onAsk: (body: NumberPatch, text: string) => void;
  onDelete: () => void;
}
