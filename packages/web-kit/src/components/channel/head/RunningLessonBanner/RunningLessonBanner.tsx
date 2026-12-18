import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { RunningLessonBannerProps } from './RunningLessonBanner.types';
import { useRunningLessonBanner } from './use-running-lesson-banner';

/**
 * A live lesson (docs/72 Part 7 item 4), pinned over its chat or listed on the chat list: whose,
 * how long it has run, when it ends, and the one filled way in, none when the server refuses a
 * join back past the end. The minutes are not announced.
 */
export function RunningLessonBanner(p: RunningLessonBannerProps) {
  const { title, meta, action, join } = useRunningLessonBanner(p);
  return (
    <section
      aria-label={title}
      className="flex flex-wrap items-center gap-3 rounded-lg border border-rule bg-lapis-wash px-3 py-2.5"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-lapis">
        <ChatGlyph name="video" />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="font-bold text-ink">{title}</p>
        <p aria-live="off" className="text-xs text-ink-2 tabular-nums">
          {meta}
        </p>
      </div>
      {action === null ? null : (
        <Button size="sm" disabled={p.busy} onClick={join}>
          {action}
        </Button>
      )}
    </section>
  );
}
