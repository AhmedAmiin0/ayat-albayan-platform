import type { DayEmptyKind } from '@/calendar/compact/CompactDay/CompactDay.types';

export interface DayEmptyProps {
  kind: DayEmptyKind;
  title: string;
  errorMessage?: string;
  onRetry: () => void;
}
