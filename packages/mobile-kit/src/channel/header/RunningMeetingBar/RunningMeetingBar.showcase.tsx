import { runningMeetingSamples } from '@ab/client-core';
import { QueryClientProvider } from '@tanstack/react-query';
import { View } from 'react-native';
import { call } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { RunningMeetingBar } from './RunningMeetingBar';

const noop = () => undefined;
const client = runningMeetingSamples(call);

/**
 * The current scheme (flip the device to dark) and an LTR row: open, before its start, a join on
 * its way and a refused one. The 48pt button is the only target; no motion.
 */
export function RunningMeetingBarShowcase() {
  const { color } = useTheme();
  const open = { studentId: 'open', tz: 'Asia/Riyadh', onJoin: noop };
  return (
    <QueryClientProvider client={client}>
      <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
        <RunningMeetingBar {...open} />
        <RunningMeetingBar {...open} studentId="early" />
        <RunningMeetingBar {...open} busy />
        <RunningMeetingBar {...open} error={t.classroom.error.meeting_ended} />
        <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
          <RunningMeetingBar {...open} />
        </View>
      </View>
    </QueryClientProvider>
  );
}
