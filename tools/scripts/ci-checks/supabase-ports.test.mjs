// Every job that starts the local Supabase first frees its host ports, through one local action.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = (p) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
const read = (p) => readFileSync(root(p), 'utf8');
const ACTION = './.github/actions/supabase-ports';
const START = /\bsupabase start\b/;
const files = readdirSync(root('.github/workflows')).filter((f) => f.endsWith('.yml'));
const starters = files.flatMap((file) =>
  Object.entries(parse(read(`.github/workflows/${file}`)).jobs)
    .map(([job, { steps = [] }]) => ({ name: `${file}/${job}`, steps }))
    .filter(({ steps }) => steps.some((s) => START.test(s.run ?? ''))),
);
const lines = () =>
  parse(read('.github/actions/supabase-ports/action.yml'))
    .runs.steps.map((s) => s.run)
    .join('\n')
    .trim()
    .split('\n');

test('every job that starts Supabase frees the ports after checkout and before the start', () => {
  assert.deepEqual(starters.map((s) => s.name).sort(), [
    'ci.yml/e2e',
    'classroom-live.yml/live',
    'store-screenshots.yml/shots',
    'ui-screens.yml/shots',
  ]);
  for (const { name, steps } of starters) {
    const at = steps.findIndex((s) => s.uses === ACTION);
    const checkout = steps.findIndex((s) => s.uses?.startsWith('actions/checkout@'));
    assert.equal(at, checkout + 1, `${name}: right after checkout, a local action needs the files`);
    assert.ok(at < steps.findIndex((s) => START.test(s.run ?? '')), `${name}: before the start`);
  }
});

test('the ports are reserved only in the shared action, before the old sockets are closed', () => {
  for (const f of files)
    assert.doesNotMatch(read(`.github/workflows/${f}`), /ip_local_reserved/, f);
  const [reserve, close] = lines();
  assert.match(reserve, /^sudo sysctl -qw net\.ipv4\.ip_local_reserved_ports=\d+-\d+$/);
  assert.match(
    close,
    /^sudo ss -\w*K\w* exclude listening /,
    'a server on these ports is left alone',
  );
});

test('both lines cover every host port of the local stack', () => {
  const [reserve, close] = lines();
  const [, from, to] = reserve.match(/=(\d+)-(\d+)$/);
  assert.ok(close.includes(`'sport >= :${from} and sport <= :${to}'`));
  const config = read('packages/db/supabase/config.toml');
  const ports = [...config.matchAll(/^(?:shadow_)?port = (\d+)$/gm)].map((m) => Number(m[1]));
  assert.ok(ports.includes(54322));
  assert.deepEqual(
    ports.filter((p) => p < Number(from) || p > Number(to)),
    [],
  );
});
