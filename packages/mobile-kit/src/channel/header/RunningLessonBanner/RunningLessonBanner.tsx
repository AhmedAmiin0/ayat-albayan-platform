import { LiveBar } from '../LiveBar';
import type { RunningLessonBannerProps } from './RunningLessonBanner.types';
import { useRunningLessonBanner } from './use-running-lesson-banner';

/**
 * A live lesson (docs/72 Part 7 item 4), pinned over its chat or listed on the chat list: whose,
 * how long it has run, when it ends, and the one filled way in; its words read as one line.
 */
export function RunningLessonBanner(p: RunningLessonBannerProps) {
  const { title, meta, label, action, join } = useRunningLessonBanner(p);
  return (
    <LiveBar
      testID="running-lesson-banner"
      title={title}
      meta={meta}
      label={label}
      action={action}
      onAction={join}
      busy={p.busy}
    />
  );
}
