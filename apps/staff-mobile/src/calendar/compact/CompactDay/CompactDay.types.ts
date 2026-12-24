import type { ReactNode } from 'react';
import type { CompactLesson } from '@/calendar/compact/CompactLessonRow';

export interface CompactDayProps<L extends CompactLesson> {
  /** The day's lessons by start; undefined until the first read answers. */
  lessons: readonly L[] | undefined;
  failed: boolean;
  onRetry: () => void;
  onOpen: (lesson: L) => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** What an empty day says when no status pill hides its lessons. */
  emptyTitle: string;
  /** The read failed with nothing saved. */
  errorMessage?: string;
  /** Rows over the status pills (the assistant's teacher pills). */
  header?: ReactNode;
}

export type DayEmptyKind = 'loading' | 'error' | 'empty';
