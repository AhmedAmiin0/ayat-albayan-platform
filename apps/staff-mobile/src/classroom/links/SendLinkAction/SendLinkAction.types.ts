import type { LessonView } from '@ab/schedule';

export interface SendLinkActionProps {
  lessonId: string;
  student: LessonView['students'][number];
  named: boolean;
}
