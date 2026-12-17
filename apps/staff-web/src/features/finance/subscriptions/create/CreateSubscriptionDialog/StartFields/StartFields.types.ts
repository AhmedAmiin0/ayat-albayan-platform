import type { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';

export interface StartFieldsProps {
  day: ReturnType<typeof useStartDay>;
  notes: string;
  onNotes: (notes: string) => void;
}
