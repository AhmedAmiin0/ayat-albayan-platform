import { posix } from 'node:path';
import { z } from 'zod';
import type { Change, Covered } from '../strength.types.ts';

/** 'Unknown' stands where there was nothing to count. */
const pct = z.object({ pct: z.number().or(z.literal('Unknown').transform(() => 0)) });
const place = z.object({ line: z.number() });
const mapSchema = z.object({
  statementMap: z.record(z.string(), z.object({ start: place, end: place })),
  s: z.record(z.string(), z.number()),
});
const jsonSchema = z.object({
  summary: z.record(z.string(), z.object({ lines: pct, branches: pct })),
  map: z.record(z.string(), mapSchema),
});

/** How often the closest statement around a line ran; null for a line in none, such as a type. */
function runsOf(line: number, { statementMap, s }: z.infer<typeof mapSchema>): number | null {
  const [closest] = Object.entries(statementMap)
    .filter(([, { start, end }]) => start.line <= line && line <= end.line)
    .toSorted(([, a], [, b]) => a.end.line - a.start.line - (b.end.line - b.start.line));
  return closest === undefined ? null : (s[closest[0]] ?? 0);
}

/** The share of the changed lines that a test reaches, in percent. */
export function touchedShare(
  lines: readonly number[],
  map: z.infer<typeof mapSchema> | undefined,
): number {
  if (map === undefined) return 0;
  const runs = lines.map((line) => runsOf(line, map)).filter((count) => count !== null);
  if (runs.length === 0) return 100;
  return Math.round((runs.filter((count) => count > 0).length / runs.length) * 1000) / 10;
}

/** Each changed file's shares, from what the runner wrote; one no test loads counts as untested. */
export function readCoverage(json: unknown, root: string, changes: readonly Change[]): Covered[] {
  const { summary, map } = jsonSchema.parse(json);
  return changes.map((change) => {
    const path = posix.join(root, change.file);
    const found = summary[path];
    return {
      ...change,
      lines: found?.lines.pct ?? 0,
      branches: found?.branches.pct ?? 0,
      touched: change.changed.length === 0 ? null : touchedShare(change.changed, map[path]),
    };
  });
}
