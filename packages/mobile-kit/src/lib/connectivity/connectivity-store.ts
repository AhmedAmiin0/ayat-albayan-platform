import {
  backoffMs,
  type ConnEvent,
  type ConnState,
  initialConnState,
  probeOnForeground,
  probeOutcome,
  reduceConn,
} from './connectivity-machine';

interface ConnectivityDeps {
  /** One cheap request to the API: true when anything answered (any HTTP status). */
  probe: () => Promise<boolean>;
  /** TanStack's onlineManager in the app: offline pauses queries instead of burning retries. */
  setOnline: (online: boolean) => void;
  /** Injectable clock (tests); the timers are the global ones, so jest's fake timers drive them. */
  now?: () => number;
}

export interface ConnectivityStore {
  getState: () => ConnState;
  subscribe: (listener: () => void) => () => void;
  /** A request got no response at all (fetch rejected): not an HTTP error. */
  reportFailure: () => void;
  /** A request got an HTTP response, any status: the API is reachable. */
  reportReached: () => void;
  /** AppState: 'active' → true, 'background' → false. Nothing probes in the background. */
  setActive: (active: boolean) => void;
  /** Probe now, skipping the rest of the backoff. */
  probeNow: () => void;
}

/** The state, its listeners and the backoff timer; `setOnline` follows every status change. */
function createMachine(setOnline: ConnectivityDeps['setOnline']) {
  const listeners = new Set<() => void>();
  let state = initialConnState;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stopTimer = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const dispatch = (event: ConnEvent) => {
    const before = state;
    state = reduceConn(state, event);
    if (before.status !== state.status) setOnline(state.status === 'online');
    if (before !== state) listeners.forEach((listener) => listener());
  };
  const schedule = (run: () => void) => {
    stopTimer();
    if (state.status === 'connecting' && state.active)
      timer = setTimeout(run, backoffMs(state.attempt));
  };
  return { state: () => state, listeners, stopTimer, dispatch, schedule };
}

/** The connection state machine with its effects: the probe loop, onlineManager, listeners. */
export function createConnectivity(deps: ConnectivityDeps): ConnectivityStore {
  const now = deps.now ?? Date.now;
  const m = createMachine(deps.setOnline);
  let probing = false;
  const probeNow = () => void probe();
  const after: Record<ReturnType<typeof probeOutcome>, () => void> = {
    stale: () => undefined,
    done: () => undefined,
    reached: () => store.reportReached(),
    failOnline: () => store.reportFailure(),
    retry: () => {
      m.dispatch({ type: 'probeFailed' });
      m.schedule(probeNow);
    },
  };
  async function probe(): Promise<void> {
    m.stopTimer();
    if (probing || !m.state().active) return;
    probing = true;
    const asked = m.state();
    const ok = await deps.probe().catch(() => false);
    probing = false;
    after[probeOutcome(asked, m.state(), ok)]();
  }
  const store: ConnectivityStore = {
    getState: m.state,
    subscribe: (listener) => {
      m.listeners.add(listener);
      return () => void m.listeners.delete(listener);
    },
    reportFailure: () => {
      if (m.state().status === 'connecting') return;
      m.dispatch({ type: 'networkFailure', at: now() });
      m.schedule(probeNow);
    },
    reportReached: () => {
      m.stopTimer();
      m.dispatch({ type: 'reached' });
    },
    setActive: (active) => switchActive({ m, active, now: now(), probe: probeNow }),
    probeNow,
  };
  return store;
}

interface Switch {
  m: ReturnType<typeof createMachine>;
  active: boolean;
  now: number;
  probe: () => void;
}

/** AppState changed: background stops the loop; foreground probes when it was away long enough. */
function switchActive({ m, active, now, probe }: Switch): void {
  if (active === m.state().active) return;
  if (!active) {
    m.stopTimer();
    m.dispatch({ type: 'background', at: now });
    return;
  }
  const check = probeOnForeground(m.state(), now);
  m.dispatch({ type: 'foreground' });
  if (check) probe();
}
