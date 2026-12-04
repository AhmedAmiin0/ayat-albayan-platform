import type { BookFailure } from '@/booking';

export interface SaveErrorProps {
  failure: BookFailure | null;
  onChangeSlot: () => void;
}
