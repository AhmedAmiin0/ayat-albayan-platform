import type { useCreateSubscription } from '@/subscribe/use-subscribe';

export interface SaveFooterProps {
  save: ReturnType<typeof useCreateSubscription>;
  studentId: string;
  canSave: boolean;
  onStartFrom: (day: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  onOpen: () => void;
}
