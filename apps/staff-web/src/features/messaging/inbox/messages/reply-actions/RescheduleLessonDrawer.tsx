import type { ReplyLesson } from '@ab/shared';
import { Drawer, RescheduleForm, studentNames } from '@/features/teaching/schedule';
import { t } from '@ab/web-kit';
import { useReplyLesson } from './use-reply-lesson';

export interface RescheduleLessonDrawerProps {
  lesson: ReplyLesson;
  onClose: () => void;
  /** The move went through (the drawer then closes). */
  onMoved: () => void;
}

/** Opens the admin's lesson drawer straight on its reschedule form (R-SCH-07). */
export function RescheduleLessonDrawer({ lesson, onClose, onMoved }: RescheduleLessonDrawerProps) {
  const read = useReplyLesson(lesson);
  const done = () => {
    onMoved();
    onClose();
  };
  if (!read.data) {
    return (
      <Drawer title={t.lessons.rescheduleTitle} onClose={onClose}>
        <p role="status" className="text-sm text-ink-2">
          {read.isPending ? t.common.loading : t.inbox.replyAction.notFound}
        </p>
      </Drawer>
    );
  }
  return (
    <Drawer title={studentNames(read.data) || t.lessons.rescheduleTitle} onClose={onClose}>
      <RescheduleForm lesson={read.data} onBack={onClose} onDone={done} />
    </Drawer>
  );
}
