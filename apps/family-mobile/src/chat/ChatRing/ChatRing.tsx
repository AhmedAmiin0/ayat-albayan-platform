import { LessonRing, t } from '@ab/mobile-kit';
import type { ChatRingProps } from './ChatRing.types';
import { useChatRing } from './use-chat-ring';

/** Beside the chat's call button (docs/79 §3): ring the teacher while the lesson window is open. */
export function ChatRing(props: ChatRingProps) {
  const { lessonId } = useChatRing(props);
  if (!lessonId) return null;
  return (
    <LessonRing
      side="family"
      lessonId={lessonId}
      studentId={props.studentId}
      name={t.lessonCall.mobile.theTeacher}
    />
  );
}
