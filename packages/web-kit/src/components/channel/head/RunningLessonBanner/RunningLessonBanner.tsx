import { LiveBar } from '@ab/web-kit/components/channel/head/LiveBar';
import type { RunningLessonBannerProps } from './RunningLessonBanner.types';
import { useRunningLessonBanner } from './use-running-lesson-banner';

/**
 * A live lesson (docs/72 Part 7 item 4), pinned over its chat or listed on the chat list: whose,
 * how long it has run, when it ends, and the one filled way in. The minutes are not announced.
 */
export function RunningLessonBanner(p: RunningLessonBannerProps) {
  const { title, meta, action, join } = useRunningLessonBanner(p);
  return (
    <LiveBar title={title} meta={meta} ticking action={action} onAction={join} busy={p.busy} />
  );
}
