import { Drawer } from '@ab/web-kit';
import { studentNames } from '@/features/teaching/schedule';
import { TeacherLessonCard } from '@/features/teaching/teacher/lessons/TeacherLessonCard';
import type { LessonDrawerProps } from './LessonDrawer.types';

export function LessonDrawer({ lesson, me, tz, onClose, onDone }: LessonDrawerProps) {
  if (!lesson) return null;
  return (
    <Drawer title={studentNames(lesson)} onClose={onClose}>
      <TeacherLessonCard
        lesson={lesson}
        tz={me?.tz ?? tz}
        fallbackLink={me?.meeting_link ?? null}
        onDone={onDone}
      />
    </Drawer>
  );
}
