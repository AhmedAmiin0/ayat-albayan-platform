import type { ChatLessonBarProps } from './ChatLessonBar.types';
import { CallRow } from './CallRow';
import { RunningBanner } from './RunningBanner';
import { useChatLessonBar } from './use-chat-lesson-bar';

/** Under the chat's header: the running lesson's banner, else the lesson call button. */
export function ChatLessonBar({ studentId }: ChatLessonBarProps) {
  const { view, button, clock } = useChatLessonBar({ studentId });
  if (view) return <RunningBanner view={view} clock={clock} studentId={studentId} />;
  return <CallRow state={button} clock={clock} studentId={studentId} />;
}
