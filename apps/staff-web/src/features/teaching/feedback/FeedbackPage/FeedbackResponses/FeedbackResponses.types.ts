import type { FeedbackTableProps } from '@/features/teaching/feedback/FeedbackTable';

export interface FeedbackResponsesProps {
  list: { data?: { items: FeedbackTableProps['rows']; total: number }; isError: boolean };
  page: number;
  onPage: (page: number) => void;
  table: Pick<FeedbackTableProps, 'teachers' | 'sort' | 'filters'>;
}
