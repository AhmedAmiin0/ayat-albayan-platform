// Dead-code gate (docs/27 §4 Wave F): knip (knip.json) may not report an issue that is not in
// refactor/guards/knip.json. The baseline lists what knip still reports on purpose (module barrels'
// public API, names kept by e8; see docs/27 §5a e8). A fixed entry passes: no PR edits the list for
// it (so none conflict); after a green push to develop, ci's «baselines» job drops it (--write, the
// list then only shrinks), so the same name cannot come back unnoticed.
// Usage: knip --reporter json --no-exit-code | node tools/scripts/ci-checks/knip-gate.mjs [--write]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';
import { parseJson, readJson } from './lint/json-file.mjs';

const knipReport = z.looseObject({
  files: z.array(z.string()).optional(),
  issues: z.array(z.looseObject({ file: z.string() })).optional(),
});
const lines = z.array(z.string());

const nameOf = (item) =>
  Array.isArray(item) ? item.map(nameOf).join('|') : (item?.name ?? String(item));

/** One sorted `<file> <kind> <name>` line per issue of a knip json report. */
export function flatten(report) {
  const out = (report.files ?? []).map((f) => `${f} files`);
  // `owners` (CODEOWNERS) is metadata of the row, not an issue.
  for (const { file, owners: _owners, ...kinds } of report.issues ?? []) {
    const lines = Object.entries(kinds).flatMap(([kind, items]) =>
      issueNames(items).map((name) => `${file} ${kind} ${name}`),
    );
    out.push(...lines);
  }
  return [...new Set(out)].sort();
}

const keyedNames = (items) =>
  Object.entries(items ?? {}).flatMap(([k, list]) => (list ?? []).map((i) => `${k}.${nameOf(i)}`));

/** A kind's items: a list of names, or names grouped by a key (`Class.member`). */
const issueNames = (items) => (Array.isArray(items) ? items.map(nameOf) : keyedNames(items));

/** `{ added, fixed }` against the baseline lines. */
export function compare(now, baseline) {
  const was = new Set(baseline);
  const is = new Set(now);
  return { added: now.filter((l) => !was.has(l)), fixed: baseline.filter((l) => !is.has(l)) };
}

function main(args) {
  const root = fileURLToPath(new URL('../../..', import.meta.url));
  const now = flatten(parseJson(readFileSync(0, 'utf8'), knipReport));
  const file = join(root, 'refactor', 'guards', 'knip.json');
  if (args.includes('--write')) writeFileSync(file, `${JSON.stringify(now, null, 2)}\n`);
  const baseline = existsSync(file) ? readJson(file, lines) : [];
  const { added, fixed } = compare(now, baseline);
  console.log(
    `knip: ${now.length} issues, baseline ${baseline.length}, new ${added.length}, fixed ${fixed.length}`,
  );
  for (const l of added) console.log(`  new: ${l}`);
  for (const l of fixed) console.log(`  fixed: ${l} (develop drops it from the baseline)`);
  if (added.length > 0) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
