import { RUNNING_MEETING_SAMPLES, runningMeetingQueryOptions } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { call } from '@ab/web-kit/lib/http/api/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RunningMeetingBar } from './RunningMeetingBar';

const noop = () => undefined;
const client = new QueryClient({
  defaultOptions: { queries: { enabled: false, gcTime: Infinity } },
});
for (const [id, read] of Object.entries(RUNNING_MEETING_SAMPLES))
  client.setQueryData(runningMeetingQueryOptions(call, id).queryKey, read);

/**
 * At 360 px in RTL and LTR, light and dark: open, before its start, a join on its way and a refused
 * one. The 44 px button is the only target; nothing moves, so reduced motion changes nothing.
 */
export function RunningMeetingBarShowcase() {
  const open = { studentId: 'open', tz: 'Asia/Riyadh', onJoin: noop };
  return (
    <QueryClientProvider client={client}>
      <div className="grid gap-3 p-4">
        {SHOWCASE_FRAMES.map((f) => (
          <section
            key={f.key}
            aria-label={f.key}
            dir={f.dir}
            data-theme={f.theme}
            className="grid max-w-90 gap-2 bg-raised p-3"
          >
            <RunningMeetingBar {...open} />
            <RunningMeetingBar {...open} studentId="early" />
            <RunningMeetingBar {...open} busy />
            <RunningMeetingBar {...open} error={t.classroom.error.meeting_ended} />
          </section>
        ))}
      </div>
    </QueryClientProvider>
  );
}
