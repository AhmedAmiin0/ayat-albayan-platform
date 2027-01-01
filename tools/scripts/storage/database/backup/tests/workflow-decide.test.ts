// The step «Decide» of db-backup.yml with the real plan/cli.ts: its answers must reach the other
// jobs, or no copy is made and nobody sees why.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { jobOf, render, stepOf } from '../testing/workflow/index.ts';

interface Decided {
  status: number | null;
  log: string;
  answers: string[];
}

/** Runs the shell lines of «Decide» as GitHub does, on a list that holds only the run `listed`. */
function decided(listed = 900): Decided {
  const temp = mkdtempSync(join(tmpdir(), 'db-backup-plan-'));
  const output = join(temp, 'output');
  const own = {
    id: listed,
    event: 'schedule',
    status: 'in_progress',
    created_at: '2026-12-23T01:17:00Z',
  };
  mkdirSync(join(temp, 'runs'));
  writeFileSync(join(temp, 'runs/runs.json'), JSON.stringify([own]));
  writeFileSync(join(temp, 'runs/jobs.json'), '[]');
  const step = stepOf('plan', 'Decide');
  const paths = { 'github.run_id': '900', 'github.event_name': 'schedule' };
  const given = Object.entries(step.env).map(([name, text]) => [
    name,
    render(text, { paths, failed: false, cancelled: false }),
  ]);
  const run = spawnSync('bash', ['-e', '-c', step.run], {
    cwd: fileURLToPath(new URL('../../../../../../', import.meta.url)),
    env: {
      PATH: process.env.PATH,
      RUNNER_TEMP: temp,
      GITHUB_OUTPUT: output,
      ...Object.fromEntries(given),
    },
    encoding: 'utf8',
  });
  const answers = readFileSync(output, 'utf8').split('\n').filter(Boolean);
  return { status: run.status, log: run.stdout, answers };
}

test('the job «plan» hands on every answer under its own name, and the log says why', () => {
  const { status, log, answers } = decided();
  assert.equal(status, 0, log);
  const names = answers.map((line) => line.split('=')[0] ?? '');
  assert.deepEqual(jobOf('plan').outputs, {
    ...Object.fromEntries(names.map((name) => [name, `\${{ steps.decide.outputs.${name} }}`])),
    attempt: '${{ github.run_attempt }}',
  });
  assert.deepEqual([names.length, answers[0]], [8, 'action=dump']);
  assert.match(log, /^action=dump\nstores=\ntest=true\nreason=\S.*\n$/);
});

test('a list that cannot be right: one red line, and no answer that could start a dump', () => {
  const { status, log, answers } = decided(899);
  assert.deepEqual([status, answers], [1, []]);
  assert.match(log, /^::error::.*no dump is made on a guess \(docs\/backups\.md\)\n$/);
});
