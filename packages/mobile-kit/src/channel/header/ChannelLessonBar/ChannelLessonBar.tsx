import { View } from 'react-native';
import { space } from '../../../theme';
import { ErrorLine } from '../../../ui/feedback/ErrorLine';
import { LessonCallButton } from '../LessonCallButton';
import { RunningLessonBanner } from '../RunningLessonBanner';
import type { ChannelLessonBarProps } from './ChannelLessonBar.types';
import { useChannelLessonBar } from './use-channel-lesson-bar';

/**
 * Under a chat's header (docs/72 Part 7 items 3, 4): the pinned banner while the lesson's room is
 * live, else the call button of the lesson window, and a refused join's reason.
 */
export function ChannelLessonBar(p: ChannelLessonBarProps) {
  const { running, call } = useChannelLessonBar(p);
  return (
    <View style={{ gap: space[2], paddingBottom: space[2] }}>
      {running ? (
        <RunningLessonBanner {...running} tz={p.tz} onJoin={p.onJoin} busy={p.busy} />
      ) : (
        <LessonCallButton state={call} tz={p.tz} onCall={p.onJoin} busy={p.busy} />
      )}
      {p.error ? <ErrorLine message={p.error} /> : null}
    </View>
  );
}
