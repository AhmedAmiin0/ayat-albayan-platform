import type { CourseCardLesson } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { Drawer, LessonDrawer } from '@/features/teaching/schedule';
import { t } from '@ab/web-kit';
import { useInvalidateCourseActions } from '@/features/teaching/course-actions/api';
import { cardLessonQuery } from './api';

interface CardLessonDrawerProps {
  studentId: string;
  lesson: CourseCardLesson;
  onClose: () => void;
  /** After a write from the drawer: what it did. */
  onDone: (message: string) => void;
}

/**
 * Loading until the full view is read; not found when the lesson moved. A write here refreshes the
 * card, which sits outside ['lessons'] and so is not reached by the drawer's own invalidation.
 */
export function CardLessonDrawer({ studentId, lesson, onClose, onDone }: CardLessonDrawerProps) {
  const read = useQuery(cardLessonQuery(lesson));
  const refresh = useInvalidateCourseActions(studentId);
  const done = (message: string) => {
    void refresh();
    onDone(message);
  };
  if (read.data) return <LessonDrawer lesson={read.data} onClose={onClose} onDone={done} />;
  return (
    <Drawer title={t.lessons.details} onClose={onClose}>
      <p role="status" className="text-sm text-ink-2">
        {read.isPending ? t.common.loading : t.common.notFound}
      </p>
    </Drawer>
  );
}
