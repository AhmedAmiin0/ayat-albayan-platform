import type { conflictsOf } from '@/features/teaching/schedule';

export interface ClashPanelProps {
  conflicts: NonNullable<ReturnType<typeof conflictsOf>>;
  reason: string;
  reasonMissing: boolean;
  onReason: (reason: string) => void;
}
