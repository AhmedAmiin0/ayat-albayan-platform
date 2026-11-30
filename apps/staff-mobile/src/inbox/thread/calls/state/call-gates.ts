import type { ActiveCallView, CallConfigView } from '@ab/shared';

const NO_ICE: CallConfigView['iceServers'] = [];
const NO_ROWS: readonly ActiveCallView[] = [];

/** Calls are on for this user: the setting, and allowed to call (inbox.send). */
export const callsOn = (config: CallConfigView | undefined): boolean =>
  config?.enabled === true && config.canCall;

/** An inbound call rings here unless the user silenced it (back on the incoming screen). */
export const ringsHere = (
  incoming: Pick<ActiveCallView, 'id'> | undefined,
  silenced: string | null,
): boolean => incoming !== undefined && incoming.id !== silenced;

export const iceOf = (config: CallConfigView | undefined): CallConfigView['iceServers'] =>
  config?.iceServers ?? NO_ICE;

/** The server's active calls, empty until the first answer. */
export const activeOf = (
  data: { rows: readonly ActiveCallView[]; startedAt: number } | undefined,
): { rows: readonly ActiveCallView[]; startedAt: number } => ({
  rows: data?.rows ?? NO_ROWS,
  startedAt: data?.startedAt ?? 0,
});
