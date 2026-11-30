import type { ActiveCallView, CallConfigView } from '@ab/shared';

const NO_ICE: CallConfigView['iceServers'] = [];
const NO_ROWS: readonly ActiveCallView[] = [];

/** Calls ring only when the server turns them on and this user may call (docs/28 §3). */
export const callSwitch = (config: CallConfigView | undefined) => ({
  enabled: config?.enabled === true && config.canCall,
  iceServers: config?.iceServers ?? NO_ICE,
});

/** The polled rows and when the poll began; nothing polled yet reads as no rows at 0. */
export const pollOf = (
  data: { rows: readonly ActiveCallView[]; startedAt: number } | undefined,
) => ({
  rows: data?.rows ?? NO_ROWS,
  startedAt: data?.startedAt ?? 0,
});
