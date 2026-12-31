import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { LessonCallButton } from '@ab/web-kit/components/channel/head/LessonCallButton';
import { RunningLessonBanner } from '@ab/web-kit/components/channel/head/RunningLessonBanner';
import type { ChannelLessonBarProps } from './ChannelLessonBar.types';
import { useChannelLessonBar } from './use-channel-lesson-bar';

/**
 * Under a chat's header (docs/72 Part 7 items 3, 4): the pinned banner while the lesson's room is
 * live, else the call button of the lesson window. Its appearing is announced, not its minutes.
 * It sticks under the page's own sticky header (--sticky-top, 0 unless the shell sets it).
 */
export function ChannelLessonBar(p: ChannelLessonBarProps) {
  const { running, call } = useChannelLessonBar(p);
  return (
    <div aria-live="polite" className="sticky top-(--sticky-top) z-10 grid gap-2 bg-raised">
      {running ? (
        <RunningLessonBanner {...running} tz={p.tz} onJoin={p.onJoin} busy={p.busy} />
      ) : (
        <LessonCallButton state={call} tz={p.tz} onCall={p.onJoin} busy={p.busy} />
      )}
      {p.error && <FormAlert>{p.error}</FormAlert>}
      {p.children}
    </div>
  );
}
