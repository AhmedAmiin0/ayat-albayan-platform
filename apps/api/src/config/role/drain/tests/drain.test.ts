import { afterEach, describe, expect, it, vi } from 'vitest';
import { pause, stopOnSignals } from '@/config/role/drain/drain';
import type { StopDeps } from '@/config/role/drain/drain.types';

interface Rig {
  deps: StopDeps;
  signal: () => void;
  steps: string[];
  exited: Promise<number>;
}

/** The process around the stop: the signal handler, the close and the exit, recorded in order. */
function rig(drainMs: number, wait: StopDeps['wait'], close?: () => Promise<void>): Rig {
  const steps: string[] = [];
  let signal = (): void => undefined;
  let exit = (_code: number): void => undefined;
  const exited = new Promise<number>((done) => {
    exit = done;
  });
  const deps: StopDeps = {
    state: { draining: false },
    drainMs,
    wait,
    close:
      close ??
      (() => {
        steps.push('close');
        return Promise.resolve();
      }),
    exit: (code) => {
      steps.push(`exit ${String(code)}`);
      exit(code);
    },
    listen: (onSignal) => {
      signal = onSignal;
    },
  };
  stopOnSignals(deps);
  return { deps, signal: () => signal(), steps, exited };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('stopOnSignals: drain, then close', () => {
  it('marks the process draining and closes only after drainMs', async () => {
    vi.useFakeTimers();
    const { deps, signal, steps, exited } = rig(8_000, pause);
    expect(deps.state.draining).toBe(false);
    signal();
    expect(deps.state.draining).toBe(true);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(steps).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    await expect(exited).resolves.toBe(0);
    expect(steps).toEqual(['close', 'exit 0']);
  });

  it('closes at once when drainMs is 0', async () => {
    vi.useFakeTimers();
    const { signal, steps, exited } = rig(0, pause);
    signal();
    await vi.advanceTimersByTimeAsync(0);
    await expect(exited).resolves.toBe(0);
    expect(steps).toEqual(['close', 'exit 0']);
  });

  it('cuts the wait on a second signal', async () => {
    vi.useFakeTimers();
    const { signal, steps, exited } = rig(8_000, pause);
    signal();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(steps).toEqual([]);
    signal();
    await expect(exited).resolves.toBe(0);
    expect(steps).toEqual(['close', 'exit 0']);
  });

  it('starts one stop only, whatever the number of signals', async () => {
    const wait = vi.fn(async () => undefined);
    const { signal, steps, exited } = rig(8_000, wait);
    signal();
    signal();
    signal();
    await exited;
    expect(wait).toHaveBeenCalledTimes(1);
    expect(wait).toHaveBeenCalledWith(8_000, expect.any(AbortSignal));
    expect(steps).toEqual(['close', 'exit 0']);
  });

  it('exits 1 when the close fails', async () => {
    const wait = async (): Promise<void> => undefined;
    const { signal, exited } = rig(0, wait, () => Promise.reject(new Error('hook failed')));
    signal();
    await expect(exited).resolves.toBe(1);
  });
});

describe('pause', () => {
  it('resolves after ms, or as soon as the cut aborts', async () => {
    vi.useFakeTimers();
    const done = vi.fn();
    const cut = new AbortController();
    void pause(5_000, cut.signal).then(done);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(done).not.toHaveBeenCalled();
    cut.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
