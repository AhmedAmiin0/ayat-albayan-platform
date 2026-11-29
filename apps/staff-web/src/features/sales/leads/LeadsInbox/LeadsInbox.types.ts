import type { ToastProps } from '@ab/web-kit';
import type { LeadSearch } from '@/features/sales/leads/types';

export interface LeadsInboxProps {
  search: LeadSearch;
  onSearch: (next: LeadSearch) => void;
}

export type Notice = Pick<ToastProps, 'message' | 'tone'>;
