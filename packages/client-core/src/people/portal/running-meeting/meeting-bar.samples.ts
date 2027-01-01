import type { Call } from '../../../core/http';
import type { PortalRunningMeeting } from '@ab/shared';
import { QueryClient } from '@tanstack/react-query';
import { runningMeetingQueryOptions } from './running-meeting.query-options';

const SAMPLE: PortalRunningMeeting = {
  running: {
    id: 'c1111111-1111-4111-8111-111111111111',
    title: 'اجتماع متابعة',
    starts_at: '2026-12-18T14:00:00.000Z',
    planned_end_at: '2026-12-18T15:00:00.000Z',
    opens_at: '2026-12-18T13:45:00.000Z',
    closes_at: '2026-12-18T17:00:00.000Z',
  },
  next_opens_at: null,
  server_now: '2026-12-18T14:05:00.000Z',
};

/** The showcases' answers: student «open» is in its meeting's window, «early» before the start. */
export function runningMeetingSamples(call: Call): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, gcTime: Infinity } },
  });
  const keyOf = (id: string) => runningMeetingQueryOptions(call, id).queryKey;
  client.setQueryData(keyOf('open'), SAMPLE);
  client.setQueryData(keyOf('early'), { ...SAMPLE, server_now: '2026-12-18T13:50:00.000Z' });
  return client;
}
