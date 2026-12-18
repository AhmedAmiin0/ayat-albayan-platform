import { Logger } from '@nestjs/common';
import type { StopDeps } from './drain.types';

const log = new Logger('Shutdown');

export const pause = (ms: number, cut: AbortSignal): Promise<void> =>
  new Promise((done) => {
    const timer = setTimeout(done, ms);
    cut.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        done();
      },
      { once: true },
    );
  });

const reasonOf = (e: unknown): string => (e instanceof Error ? (e.stack ?? e.message) : String(e));

async function stop(deps: StopDeps, cut: AbortSignal): Promise<void> {
  deps.state.draining = true;
  await deps.wait(deps.drainMs, cut);
  await deps.close().then(
    () => deps.exit(0),
    (e: unknown) => {
      log.error(`shutdown failed: ${reasonOf(e)}`);
      deps.exit(1);
    },
  );
}

/**
 * docs/09 «Draining a copy»: the first stop signal marks the process draining and keeps it serving
 * for `drainMs`, so the load balancer's check takes it out of the pool before the server closes.
 * Once Fastify closes, a request on a pooled connection gets 503, which the balancer never retries,
 * nor a POST that fails after its connection was made. No Nest hook runs before app.close(), so
 * the clients they close stay open through the drain. A second signal cuts the wait.
 */
export function stopOnSignals(deps: StopDeps): void {
  const cut = new AbortController();
  let started = false;
  deps.listen(() => {
    if (started) {
      cut.abort();
      return;
    }
    started = true;
    void stop(deps, cut.signal);
  });
}
