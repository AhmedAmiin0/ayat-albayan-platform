import type { ChatLink } from '@/features/sales/pipeline/api';

export interface CardActionsProps {
  canMove: boolean;
  pending: boolean;
  moveLabel: string;
  chat: ChatLink | null;
  onMove: (opener: HTMLElement) => void;
}
