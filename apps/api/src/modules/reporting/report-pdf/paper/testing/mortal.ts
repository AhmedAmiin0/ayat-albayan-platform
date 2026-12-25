import type { Through } from './report-paper.world.types';

// Test helper (not a test): a process that is killed.

const never = () => new Promise<never>(() => undefined);

/**
 * The process dies when its `steps`-th call has taken effect: that call and every later one never
 * answer, and nothing of it is cleaned up. 0 = before it did anything.
 */
export function mortal(steps: number): Through {
  let left = steps;
  const call = async (run: () => unknown): Promise<unknown> => {
    if (left === 0) return never();
    left -= 1;
    const out = await run();
    return left === 0 ? never() : out;
  };
  return (part) =>
    new Proxy(part, {
      get(target, key) {
        const value: unknown = Reflect.get(target, key);
        if (typeof value !== 'function') return value;
        return (...args: unknown[]) => call(() => Reflect.apply(value, target, args) as unknown);
      },
    });
}
