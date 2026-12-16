import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { z } from 'zod';
import { measured, writePerf } from '../support/teaching/mushaf-perf';

// docs/73 «Performance tests»: the web main bundle grows by at most 5 KB gzip. Compares one app's
// entry chunks (the manifest's entries, their static imports and their CSS) between two builds
// made with `vite build --manifest`, writes `bundle-growth-<app>` into the perf file and exits 1
// when the budget is missed. The page files and the font are fetched at runtime, never bundled.
//   node --import tsx scripts/mushaf-bundle.ts <app> <base dist> <head dist>

const LIMIT = 5 * 1024;

const chunk = z.object({
  file: z.string(),
  isEntry: z.boolean().optional(),
  imports: z.array(z.string()).optional(),
  css: z.array(z.string()).optional(),
});
const manifest = z.record(z.string(), chunk);
type Manifest = z.infer<typeof manifest>;

const args = z.tuple([z.string(), z.string(), z.string()]);

function readManifest(dist: string): Manifest {
  return manifest.parse(JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8')));
}

const filesOf = (c: z.infer<typeof chunk>): string[] => [c.file, ...(c.css ?? [])];

/** Every file loaded before the app starts: the entries and what they import statically. */
function entryFiles(m: Manifest): Set<string> {
  const seen = new Set<string>();
  const queue = Object.keys(m).filter((key) => m[key]?.isEntry === true);
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(...(m[key]?.imports ?? []));
  }
  return new Set([...seen].flatMap((key) => filesOf(manifestChunk(m, key))));
}

function manifestChunk(m: Manifest, key: string): z.infer<typeof chunk> {
  return chunk.parse(m[key]);
}

/** gzip bytes of an app's entry chunks. */
function entryGzBytes(dist: string): number {
  const files = [...entryFiles(readManifest(dist))];
  return files.reduce((sum, f) => sum + gzipSync(readFileSync(join(dist, f))).length, 0);
}

function main(): void {
  const [app, baseDist, headDist] = args.parse(process.argv.slice(2));
  const base = entryGzBytes(baseDist);
  const head = entryGzBytes(headDist);
  const entry = measured({
    value: head - base,
    limit: LIMIT,
    unit: 'bytes gz',
    note: `entry chunks: base ${base}, head ${head}`,
  });
  writePerf({ [`bundle-growth-${app}`]: entry });
  process.exitCode = entry.ok ? 0 : 1;
}

main();
