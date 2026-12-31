import { LiveBar } from '@ab/web-kit/components/channel/head/LiveBar';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { RunningMeetingBarProps } from './RunningMeetingBar.types';
import { useRunningMeetingBar } from './use-running-meeting-bar';

/**
 * In a child's chat, the meeting the child was invited to while it can be joined (docs/81 §3). It
 * sits in ChannelLessonBar's pinned region, under the lesson's bar, and that region announces it.
 */
export function RunningMeetingBar(p: RunningMeetingBarProps) {
  const { bar, busy, error } = useRunningMeetingBar(p);
  return (
    <>
      {bar && (
        <LiveBar
          title={bar.title}
          meta={bar.meta}
          quiet
          action={bar.action}
          actionLabel={bar.actionLabel}
          onAction={() => p.onJoin(bar.meetingId)}
          busy={busy}
        />
      )}
      {error && <FormAlert>{error}</FormAlert>}
    </>
  );
}
