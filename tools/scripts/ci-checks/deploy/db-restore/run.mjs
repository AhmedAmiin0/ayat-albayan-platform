// Proves docs/backups.md: copies the local Supabase database the way the nightly run does, restores
// the copy with the commands written on the page into a second, empty one, and compares the two.
// Only ever the two local databases: the source is fixed here, and a target elsewhere is refused.
//   node tools/scripts/ci-checks/deploy/db-restore/run.mjs <empty work dir>   (ci.yml, job e2e)
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { differences, emptySections, report } from './compare.mjs';
import { takeCopy } from './copy.mjs';
import { restoreSteps, stepsUnder } from './doc-steps.mjs';
import { runSteps } from './session.mjs';
import { snapshot } from './snapshot.mjs';

const REPO = fileURLToPath(new URL('../../../../../', import.meta.url));
const SOURCE = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const PAGE = readFileSync(join(REPO, 'docs/backups.md'), 'utf8');
const KEY = 'ayat-backup.key';
const COPIES = [
  { name: 'a copy of tonight', older: false },
  { name: 'an older copy', older: true },
];

const work = resolve(process.argv[2] ?? '');
const keyFile = join(work, KEY);

const localOnly = (url) => {
  const { hostname } = new URL(url);
  if (hostname !== '127.0.0.1') throw new Error('the restore target is not the local database');
  return url;
};

/** The folder a person restores in: the downloaded copy, its checksum and the private key. */
function restoreFolder(dir) {
  const folder = join(dir, 'restore');
  mkdirSync(folder);
  copyFileSync(keyFile, join(folder, KEY));
  for (const file of readdirSync(join(dir, 'backup')))
    copyFileSync(join(dir, 'backup', file), join(folder, file));
  return folder;
}

async function problemsOf({ name, older }, { recipient, source }) {
  const steps = restoreSteps(PAGE, { older });
  const dir = join(work, older ? 'older' : 'current');
  takeCopy({ dir, older, url: SOURCE, recipient });
  const session = { cwd: restoreFolder(dir), env: { REPO } };
  const { failed, targetUrl } = runSteps(steps, session);
  const found = differences(source, await snapshot(localOnly(targetUrl)));
  const stopped = runSteps(stepsUnder(PAGE, '## Monthly restore test'), session);
  return [
    ...[...failed, ...stopped.failed].map((title) => `the step «${title}» failed`),
    ...(found.length > 0 ? [report(found)] : []),
  ].map((problem) => `${name}: ${problem}`);
}

async function main() {
  mkdirSync(work, { recursive: true });
  execFileSync('age-keygen', ['-o', keyFile], { stdio: 'ignore' });
  const recipient = execFileSync('age-keygen', ['-y', keyFile]).toString().trim();
  const source = await snapshot(SOURCE);
  const problems = emptySections(source).map((name) => `nothing to compare in the source: ${name}`);
  // One after the other: both restore into the same scratch database, as the page sets it up.
  for (const copy of COPIES)
    problems.push(
      ...(await problemsOf(copy, { recipient, source }).catch((e) => [
        `${copy.name}: ${e.message}`,
      ])),
    );
  return problems;
}

const problems = await main();
for (const problem of problems) console.error(`\n✗ ${problem}`);
if (problems.length === 0) console.log('\n✓ both copies restore to the same database');
process.exitCode = problems.length === 0 ? 0 : 1;
