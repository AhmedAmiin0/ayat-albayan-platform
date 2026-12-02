// Whether a move PR may skip e2e (ci.yml «changes», step «move PR»; docs/32 g1). Usage:
//   git diff --name-status -M50% <base>...HEAD |
//     node tools/scripts/ci-checks/pure-move/move-e2e.mjs
//   exit 0 = may skip
// pure-move-check must pass too (the step runs it after). Only plain folder moves qualify: the diff
// adds or changes a move map, no map renames an identifier, no file changes its name (a stem rename
// lets string literals follow it), no web route moves (its URL would change), and nothing e2e reads
// at start-up changes (e2e/, workflows, any *.config.*, tsconfig, the route tree). FAIL SAFE:
// anything else = e2e runs.
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { parseJson } from '../lint/json-file.mjs';
import { parseNameStatus } from './git.mjs';

const MAP = /^refactor\/moves\/[^/]+\.json$/;
const STARTUP =
  /^(e2e\/|\.github\/)|(^|\/)([^/]+\.config\.[cm]?[jt]s|tsconfig[^/]*\.json|routeTree\.gen\.ts)$/;
const ROUTES = /^apps\/staff-web\/src\/routes\//;

const renameCount = z
  .union([
    z.record(z.string(), z.unknown()).transform((r) => Object.keys(r).length),
    z.null().or(z.undefined()).transform(() => 0),
  ])
  .catch(1);
const mapRenames = z
  .looseObject({ renames: z.unknown().optional() })
  .transform((map) => map.renames)
  .catch(undefined)
  .pipe(renameCount);

/** Map text → number of identifier renames (a `renames` that is not an object counts as one). */
const renamesIn = (text) => parseJson(text, mapRenames);

const isRename = (e) => e.status.startsWith('R');
const ENTRY_CHECKS = [
  (e) => [e.from, e.to].some((f) => STARTUP.test(f)) && `${e.to} is read when e2e starts`,
  (e) =>
    isRename(e) && posix.basename(e.from) !== posix.basename(e.to) && `${e.from} changes its name`,
  (e) => isRename(e) && [e.from, e.to].some((f) => ROUTES.test(f)) && `route ${e.from} moves`,
];
const entryReason = (e) => ENTRY_CHECKS.map((check) => check(e)).find(Boolean);

/** `{ skip, reason }` for name-status entries; `readMap(file)` reads a map at head. */
export function moveVerdict(entries, readMap) {
  const maps = entries.filter((e) => MAP.test(e.to) && /^[AMR]/.test(e.status));
  if (maps.length === 0) return { skip: false, reason: 'no move map in the diff' };
  const blocked = entries.map(entryReason).find(Boolean);
  if (blocked !== undefined) return { skip: false, reason: blocked };
  const renames = maps.reduce((n, e) => n + renamesIn(readMap(e.to)), 0);
  if (renames > 0) return { skip: false, reason: `${renames} identifier rename(s)` };
  return { skip: true, reason: 'plain folder moves' };
}

function main() {
  let verdict;
  try {
    verdict = moveVerdict(parseNameStatus(readFileSync(0, 'utf8')), (f) => readFileSync(f, 'utf8'));
  } catch (e) {
    verdict = { skip: false, reason: `error: ${e instanceof Error ? e.message : e}` };
  }
  console.log(`move-e2e: ${verdict.skip ? 'may skip e2e' : 'e2e runs'} (${verdict.reason})`);
  process.exit(verdict.skip ? 0 : 1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
