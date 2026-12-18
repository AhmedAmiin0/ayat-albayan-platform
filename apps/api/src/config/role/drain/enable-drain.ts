import { ShutdownSignal } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { AppRole } from '@/config/role/app-role';
import { pause, stopOnSignals } from './drain';
import { drainMs } from './drain-ms';
import { registerLbCheck } from './lb-check';

/** Docker's stop and a Ctrl-C drain here; Nest keeps its own handler for the other signals. */
const DRAINED: readonly string[] = [ShutdownSignal.SIGTERM, ShutdownSignal.SIGINT];
const OTHERS = Object.values(ShutdownSignal).filter((s) => !DRAINED.includes(s));

/**
 * In place of app.enableShutdownHooks(), whose SIGTERM handler runs the hooks at once. The process
 * exits itself after the close: node is PID 1 in its container, where the kernel ignores the signal
 * Nest re-raises to end the process once its own listener is gone.
 */
export function enableDrain(app: NestFastifyApplication, role: AppRole): void {
  const state = { draining: false };
  registerLbCheck(app, state);
  app.enableShutdownHooks(OTHERS);
  stopOnSignals({
    state,
    drainMs: drainMs(role),
    wait: pause,
    close: () => app.close(),
    exit: (code) => process.exit(code),
    listen: (onSignal) => {
      for (const signal of DRAINED) process.on(signal, onSignal);
    },
  });
}
