import type { RowWord } from '@/sales/sales/components/SalesLessonRow/SalesLessonRow.types';

export interface RowLineProps {
  time: string;
  timeWidth: number;
  who: string;
  subtitle: string;
  words: RowWord[];
}
