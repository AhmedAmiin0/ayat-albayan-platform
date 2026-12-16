import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';

// The performance budgets of docs/73, written to one JSON file that the CI job uploads
// (classroom-live.yml, artifact mushaf-perf.json). Every spec merges its own entries into it.
// p50 / p95 are nearest-rank percentiles over every kept sample. Only the very first sample of a
// timed series is dropped (the first message also opens the publisher's data channel); nothing
// else is excluded.

export const PERF_FILE = process.env.MUSHAF_PERF_FILE ?? 'test-results/mushaf-perf.json';

const entry = z.object({
  p50: z.number(),
  p95: z.number(),
  n: z.number(),
  limit: z.number(),
  ok: z.boolean(),
  unit: z.string(),
  note: z.string().optional(),
});
type Entry = z.infer<typeof entry>;
const perfFile = z.record(z.string(), entry);

/** Nearest-rank percentile of sorted values (0 for none). */
export function percentile(sorted: number[], p: number): number {
  const rank = Math.max(1, Math.ceil(p * sorted.length));
  return sorted[rank - 1] ?? 0;
}

const round = (n: number): number => Math.round(n * 10) / 10;

interface Timed {
  samples: number[];
  limit: number;
  /** At least this many kept samples, or the budget is missed. */
  minN: number;
  /** Drop the first sample (a series of repeated live messages). */
  dropFirst: boolean;
  note?: string;
}

/** A latency budget in ms: met when p95 ≤ limit with enough samples. */
export function timed(input: Timed): Entry {
  const kept = input.dropFirst ? input.samples.slice(1) : input.samples;
  const sorted = [...kept].sort((a, b) => a - b);
  const p95 = round(percentile(sorted, 0.95));
  const ok = sorted.length >= input.minN && p95 <= input.limit;
  const note = input.note === undefined ? {} : { note: input.note };
  const p50 = round(percentile(sorted, 0.5));
  return { p50, p95, n: sorted.length, limit: input.limit, ok, unit: 'ms', ...note };
}

interface Measured {
  value: number;
  limit: number;
  unit: string;
  n?: number;
  note?: string;
}

/** A single measured quantity (a size, a count): met when value ≤ limit. */
export function measured(input: Measured): Entry {
  const note = input.note === undefined ? {} : { note: input.note };
  const { value, limit, unit } = input;
  return { p50: value, p95: value, n: input.n ?? 1, limit, ok: value <= limit, unit, ...note };
}

function readPerf(): Record<string, Entry> {
  return existsSync(PERF_FILE) ? perfFile.parse(JSON.parse(readFileSync(PERF_FILE, 'utf8'))) : {};
}

/** Merges `entries` into the perf file (a retry replaces its own entries). */
export function writePerf(entries: Record<string, Entry>): void {
  mkdirSync(dirname(PERF_FILE), { recursive: true });
  const all = { ...readPerf(), ...entries };
  writeFileSync(PERF_FILE, `${JSON.stringify(all, null, 2)}\n`);
  for (const [name, e] of Object.entries(entries))
    console.log(`[mushaf-perf] ${name}: ${JSON.stringify(e)}`);
}

/** The names of the missed budgets among `entries` (empty = all met). */
export const missed = (entries: Record<string, Entry>): string[] =>
  Object.entries(entries)
    .filter(([, e]) => !e.ok)
    .map(([name]) => name);
