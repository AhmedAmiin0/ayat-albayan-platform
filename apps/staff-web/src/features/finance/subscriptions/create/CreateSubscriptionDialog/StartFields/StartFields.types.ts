import type { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';

export interface StartFieldsProps {
  start: ReturnType<typeof useStartDay>;
  notes: string;
  setNotes: (notes: string) => void;
}
