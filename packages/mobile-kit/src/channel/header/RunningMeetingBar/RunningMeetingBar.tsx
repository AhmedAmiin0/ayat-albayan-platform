import { View } from 'react-native';
import { ErrorLine } from '../../../ui/feedback/ErrorLine';
import { LIVE_BAR as S } from '../live-bar.styles';
import { LiveBar } from '../LiveBar';
import type { RunningMeetingBarProps } from './RunningMeetingBar.types';
import { useRunningMeetingBar } from './use-running-meeting-bar';

/** In a child's chat, the meeting the child was invited to while it can be joined (docs/81 §3). */
export function RunningMeetingBar(p: RunningMeetingBarProps) {
  const { bar } = useRunningMeetingBar(p);
  if (!bar && !p.error) return null;
  return (
    <View accessibilityLiveRegion="polite" style={S.stack}>
      {bar ? (
        <LiveBar
          testID="running-meeting-bar"
          title={bar.title}
          meta={bar.meta}
          label={bar.label}
          action={bar.action}
          actionLabel={bar.actionLabel}
          onAction={() => p.onJoin(bar.meetingId)}
          busy={p.busy}
          quiet
        />
      ) : null}
      {p.error ? <ErrorLine message={p.error} /> : null}
    </View>
  );
}
