import { createUpdateChecker, deviceNowMs } from '@ab/client-core';
import { useState } from 'react';
import { logWarning } from '../../lib/log/log';
import { useOnAppActive } from '../../lib/presence/use-on-app-active';
import type { UpdatesPort } from './updates.port';

interface UpdateReady {
  ready: boolean;
  /** Reloads into the downloaded update; a failure is logged and the app goes on. */
  restart: () => Promise<void>;
}

/** Checks when the app comes back to the foreground; never reloads by itself. */
export function useUpdateReady(port: UpdatesPort): UpdateReady {
  const [checker] = useState(() => createUpdateChecker({ source: port, now: deviceNowMs }));
  const [ready, setReady] = useState(false);
  useOnAppActive(() => void checker.onActive().then(setReady));
  return { ready, restart: () => port.reload().catch(logWarning) };
}
