import { CallButton } from './CallButton';
import type { Props } from './ChatLessonBar.types';
import { RunningBanner } from './RunningBanner';
import { useChatLessonBar } from './use-chat-lesson-bar';

/** Pinned above the family's chat: the running lesson's banner, else the lesson call button. */
export function ChatLessonBar({ student }: Props) {
  const { view, button, tz } = useChatLessonBar({ student });
  if (view) return <RunningBanner view={view} tz={tz} />;
  return <CallButton state={button} tz={tz} />;
}
