import type { NumberView } from '@ab/shared';
import type { updateNumber } from '@/features/messaging/numbers/numbers-api';

export interface NumberActionsProps {
  view: NumberView;
}

export type NumberPatch = Parameters<typeof updateNumber>[0]['body'];

export interface NumberAsk {
  body: NumberPatch;
  text: string;
}
