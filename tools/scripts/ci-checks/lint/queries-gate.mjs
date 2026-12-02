// Repositories, not queries (docs/32 R8, D2, correction 14): no new `*queries.ts(x)` file and no
// new `class XQueries` in apps/, packages/ or e2e/. refactor/guards/queries.json lists the ones
// that predate the rule; lane R renames them to `x.repo.ts` / `XRepo`. A listed file that is gone
// or no longer qualifies passes (no PR edits the list for it); ci's «baselines» job drops it on
// develop (--write), so the list only shrinks.
// Usage: node tools/scripts/ci-checks/lint/queries-gate.mjs [--write]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';
import { readJson } from './json-file.mjs';

const ROOTS = ['apps', 'packages', 'e2e'];
const NAME = /queries\.tsx?$/;
const CLASS = /\bclass \w+Queries\b/;

/**
 * True when `path` (with its `read()` text) is a queries file: by name, or by a `class XQueries`.
 */
export function isQueries(path, read) {
  if (!/\.tsx?$/.test(path)) return false;
  return NAME.test(path) || CLASS.test(read());
}

/**
 * `{ added, fixed }`: queries files not in the list, and listed files that are not queries files
 * now.
 */
export function compare(now, listed) {
  const is = new Set(now);
  const was = new Set(listed);
  return { added: now.filter((f) => !was.has(f)), fixed: listed.filter((f) => !is.has(f)) };
}

/** Tracked paths under the roots; the list passed the 1 MiB default buffer (ENOBUFS in CI). */
export function trackedFiles(root, run = execFileSync) {
  const options = { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 };
  return run('git', ['ls-files', '--', ...ROOTS], options).split('\n').filter((p) => p !== '');
}

function main(args) {
  const root = fileURLToPath(new URL('../../../..', import.meta.url));
  const paths = trackedFiles(root).filter((p) => existsSync(join(root, p)));
  const now = paths.filter((p) => isQueries(p, () => readFileSync(join(root, p), 'utf8'))).sort();
  const file = join(root, 'refactor', 'guards', 'queries.json');
  if (args.includes('--write')) writeFileSync(file, `${JSON.stringify(now, null, 2)}\n`);
  const listed = existsSync(file) ? readJson(file, z.array(z.string())) : [];
  const { added, fixed } = compare(now, listed);
  console.log(`queries: ${now.length} files, listed ${listed.length}, new ${added.length}, gone ${fixed.length}`);
  for (const f of added) console.log(`  new: ${f} (a repository: x.repo.ts with class XRepo)`);
  for (const f of fixed) console.log(`  gone: ${f} (develop drops it from the list)`);
  if (added.length > 0) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
