import type { CaptureGuard } from './capture-guard.port';

/** Every guard gets each call; one refusal rejects after the others ran. */
export function allGuards(guards: readonly CaptureGuard[]): CaptureGuard {
  return {
    block: async () => {
      await Promise.all(guards.map((guard) => guard.block()));
    },
    allow: async () => {
      await Promise.all(guards.map((guard) => guard.allow()));
    },
  };
}
