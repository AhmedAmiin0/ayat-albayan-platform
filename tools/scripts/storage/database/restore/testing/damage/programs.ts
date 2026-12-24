// The programs of a restore on the machine of the check. $WORK holds what its steps have made:
// key.txt, public/recipient.txt, copy.dump, names.txt.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Outcome, Programs } from './damage.types.ts';
import type { Environment } from './environment.schemas.ts';

type Command = readonly string[];

// A statement, not PGOPTIONS: only as a statement may `postgres` switch the triggers off.
const TRIGGERS_OFF = 'set session_replication_role = replica;\n';
// One name for every thin copy: open.sh takes no other form.
const THIN = 'ayat-db-2026-01-01T0000Z.dump.age';

function start([program = '', ...args]: Command, env = {}, input = ''): Outcome {
  const run = spawnSync(program, args, {
    env: { ...process.env, ...env },
    input,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  return { status: run.status, log: `${run.stdout}${run.stderr}${run.error?.message ?? ''}` };
}

/** Runs one after the other and stops at the first that fails. */
function each(commands: readonly Command[]): Outcome {
  let last: Outcome = { status: 0, log: '' };
  for (const command of commands) {
    last = start(command);
    if (last.status !== 0) return last;
  }
  return last;
}

/** Makes and locks a copy with only these parts of the database, the way the night does. */
function thinCopy({ PG_BIN, TARGET_URL, WORK }: Environment, parts: readonly string[]): Outcome {
  const thin = join(WORK, 'thin');
  rmSync(thin, { recursive: true, force: true });
  mkdirSync(join(thin, 'copy'), { recursive: true });
  const plain = join(thin, 'plain.dump');
  const locked = join(thin, 'copy', THIN);
  const recipient = readFileSync(join(WORK, 'public/recipient.txt'), 'utf8').trim();
  const made = each([
    [join(PG_BIN, 'pg_dump'), `--dbname=${TARGET_URL}`, '--format=custom', ...parts, '-f', plain],
    ['age', '-r', recipient, '-o', locked, plain],
  ]);
  if (made.status !== 0) return made;
  const hash = createHash('sha256').update(readFileSync(locked)).digest('hex');
  writeFileSync(`${locked}.sha256`, `${hash}  ${THIN}\n`);
  return made;
}

/** `scripts` is the folder of the restore scripts. */
export function thisMachine(environment: Environment, scripts: string): Programs {
  const { WORK, TARGET_URL, PG_BIN } = environment;
  const at = (path: string): string => join(WORK, path);
  const psql = [join(PG_BIN, 'psql'), '-X', '-v', 'ON_ERROR_STOP=1', '--single-transaction'];
  const script = (name: string, env = {}): Outcome =>
    start(['bash', join(scripts, name)], { ...environment, ...env });

  return {
    sql: (text) =>
      start([...psql, `--dbname=${TARGET_URL}`, '-f', '-'], {}, `${TRIGGERS_OFF}${text}\n`),

    compare: () => {
      const report = at('report.txt');
      rmSync(report, { force: true });
      const outcome = script('compare.sh', { REPORT: report });
      return { ...outcome, report: existsSync(report) ? readFileSync(report, 'utf8') : '' };
    },

    needs: (lost) => {
      const names = readFileSync(at('names.txt'), 'utf8').split('\n');
      writeFileSync(at('names-left.txt'), names.filter((name) => name !== lost).join('\n'));
      return script('needs.sh', { NAMES: at('names-left.txt') });
    },

    // In a work folder of its own: the opened copy of the check is still needed after this one.
    open: (parts) => {
      const made = thinCopy(environment, parts);
      if (made.status !== 0) return made;
      return script('open.sh', {
        WORK: at('thin/work'),
        COPY: at('thin/copy'),
        KEY: at('key.txt'),
      });
    },
  };
}
