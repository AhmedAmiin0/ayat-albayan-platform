// Runs one script of the nightly database copy the way a workflow step does: in a folder of its
// own, with stand-ins for the outside programs first on PATH.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ScriptInput, ScriptRun } from './run-script.types.ts';

const SCRIPTS = fileURLToPath(new URL('..', import.meta.url));

// A test that forgets a stand-in must never reach a real database, store or watcher.
const REFUSED = Object.fromEntries(
  ['pg_dump', 'psql', 'aws', 'curl', 'gh'].map((name) => [name, 'exit 97']),
);

function put(folder: string, files: Readonly<Record<string, string>>, mode = 0o644): void {
  for (const [path, content] of Object.entries(files)) {
    const file = join(folder, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    chmodSync(file, mode);
  }
}

const filesIn = (folder: string): string[] =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((path) => statSync(join(folder, path)).isFile())
    .sort();

const contents = (folder: string): Record<string, string> =>
  Object.fromEntries(
    filesIn(folder).map((path) => [path, readFileSync(join(folder, path), 'utf8')]),
  );

const openToOthers = (folder: string): string[] =>
  filesIn(folder).filter((path) => (statSync(join(folder, path)).mode & 0o077) !== 0);

const lines = (file: string): string[] =>
  existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];

const pair = (line: string): [string, string] => {
  const at = line.indexOf('=');
  return [line.slice(0, at), line.slice(at + 1)];
};

const standIn = (name: string, body: string): string =>
  [
    '#!/bin/sh',
    `call="$(printf '%s' "${name} $*" | tr '\\n' ' ')"`,
    `printf '%s\\n' "$call" >> "$SCRIPT_CALLS"`,
    `${body}\n`,
  ].join('\n');

/** `script` is a path inside the backup folder: `dump.sh`, `plan/facts.sh`. */
export function runScript(script: string, input: ScriptInput = {}): ScriptRun {
  const root = mkdtempSync(join(tmpdir(), 'db-backup-'));
  const at = (name: string): string => join(root, name);
  for (const name of ['bin', 'work', 'temp']) mkdirSync(at(name));
  const programs = Object.entries({ ...REFUSED, ...input.programs });
  const bodies = programs.map(([name, body]) => [name, standIn(name, body)]);
  put(at('bin'), Object.fromEntries(bodies), 0o755);
  put(at('work'), input.files ?? {});
  writeFileSync(at('output'), '');
  const env = {
    PATH: `${at('bin')}:${process.env.PATH ?? ''}`,
    HOME: root,
    RUNNER_TEMP: at('temp'),
    GITHUB_OUTPUT: at('output'),
    SCRIPT_CALLS: at('calls'),
    ...input.env,
  };
  const run = spawnSync('bash', [join(SCRIPTS, script), ...(input.args ?? [])], {
    cwd: at('work'),
    env,
    encoding: 'utf8',
  });
  return {
    status: run.status,
    log: `${run.stdout}${run.stderr}`,
    outputs: Object.fromEntries(lines(at('output')).map(pair)),
    calls: lines(at('calls')),
    files: contents(at('work')),
    open: openToOthers(at('work')),
    temp: contents(at('temp')),
    folder: at('work'),
  };
}
