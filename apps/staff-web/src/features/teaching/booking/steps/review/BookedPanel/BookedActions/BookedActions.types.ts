import type { BookedPanelState } from '@/features/teaching/booking/steps/review/BookedPanel/BookedPanel.types';

export interface BookedActionsProps {
  state: BookedPanelState;
  teacherId: string;
  chatPhone: string | null | undefined;
}
