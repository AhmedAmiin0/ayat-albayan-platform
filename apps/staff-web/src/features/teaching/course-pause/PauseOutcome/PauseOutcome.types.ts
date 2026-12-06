import type { PauseDraft } from '@/features/teaching/course-pause/pause-form';

export interface PauseOutcomeProps {
  studentId: string;
  today: string;
  draft: PauseDraft;
}
