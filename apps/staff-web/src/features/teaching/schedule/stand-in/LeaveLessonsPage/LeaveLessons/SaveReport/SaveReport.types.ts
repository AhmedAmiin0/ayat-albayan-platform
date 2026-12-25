import type { RefObject } from 'react';
import type { SaveSummary } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';

export interface SaveReportProps {
  summary: SaveSummary;
  /** Takes the focus when what had it left the page. */
  ref: RefObject<HTMLElement | null>;
}
