// Test-only: the real generated page files and a sub-millisecond clock for the phone benchmarks.
// jest-expo's performance.now is Date based (whole milliseconds), so Node's own clock is read.
import { MUSHAF_SET } from '@ab/shared/mushaf';

interface Fs {
  readFileSync(path: string, encoding: 'utf8'): string;
}
interface PerfHooks {
  performance: { now(): number };
}
const fs = jest.requireActual<Fs>('fs');
const clock = jest.requireActual<PerfHooks>('perf_hooks').performance;
declare const __dirname: string;
const SET_DIR = `${__dirname}/../../../../../../apps/family-web/public/mushaf/${MUSHAF_SET}`;

/** docs/73 «Phone: page parse and layout ≤ 30 ms». */
export const BUDGET_MS = 30;

/** The largest page file of the set (by bytes and by words). */
export const LONGEST_PAGE = 585;

export const pageFile = (page: number): string =>
  fs.readFileSync(`${SET_DIR}/${page}.json`, 'utf8');

/** How long `run` takes, in milliseconds with sub-millisecond precision. */
export async function timed(run: () => unknown): Promise<number> {
  const start = clock.now();
  await run();
  return clock.now() - start;
}

export const p95 = (values: number[]): number =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1] ?? Infinity;

/** Two decimals, for the printed numbers. */
export const ms = (value: number): number => Math.round(value * 100) / 100;
