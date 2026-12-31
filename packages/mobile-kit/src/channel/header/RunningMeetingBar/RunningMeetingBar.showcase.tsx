import { RUNNING_MEETING_SAMPLES, runningMeetingQueryOptions } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { View } from 'react-native';
import { call } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { RunningMeetingBar } from './RunningMeetingBar';

const noop = () => undefined;
const client = new QueryClient({
  defaultOptions: { queries: { enabled: false, gcTime: Infinity } },
});
for (const [id, read] of Object.entries(RUNNING_MEETING_SAMPLES))
  client.setQueryData(runningMeetingQueryOptions(call, id).queryKey, read);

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
