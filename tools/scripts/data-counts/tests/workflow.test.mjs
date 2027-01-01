import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

const file = new URL('../../../../.github/workflows/data-counts.yml', import.meta.url);
const doc = parse(readFileSync(file, 'utf8'));
const job = doc.jobs.counts;
const stepsUsing = (text) => job.steps.filter((step) => JSON.stringify(step).includes(text));

test('workflow: dispatch only, with a domain and a sha', () => {
  assert.deepEqual(Object.keys(doc.on), ['workflow_dispatch']);
  assert.deepEqual(Object.keys(doc.on.workflow_dispatch.inputs), ['domain', 'sha']);
});

test('workflow: one job in the prod-readonly environment that can only read the repo', () => {
  assert.deepEqual(Object.keys(doc.jobs), ['counts']);
  assert.equal(job.environment, 'prod-readonly');
  assert.deepEqual(doc.permissions, { contents: 'read' });
  assert.deepEqual(job.permissions, { contents: 'read' });
});

test('workflow: the runner comes from develop and only the counts file comes from the sha', () => {
  assert.equal(job.steps[0].with.ref, 'develop');
  const reads = stepsUsing('git show').map((step) => step.run);
  assert.equal(reads.length, 1);
  assert.match(reads[0], /git show "\$SHA:tools\/scripts\/data-counts\/\$DOMAIN\.sql"/);
});

test('workflow: the domain and the sha are checked before either is used', () => {
  const [domain, sha] = stepsUsing('git show')[0].run.split('\n');
  assert.ok(domain.startsWith('[[ "$DOMAIN" =~ ^[a-z][a-z0-9-]*$ ]] || {'));
  assert.ok(sha.startsWith('[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || {'));
  assert.deepEqual([domain.endsWith('exit 1; }'), sha.endsWith('exit 1; }')], [true, true]);
});

test('workflow: only the read-only Hostinger connection receives SSH secrets', () => {
  assert.equal(job.if, "github.ref == 'refs/heads/develop'");
  const holders = stepsUsing('secrets.');
  assert.equal(holders.length, 1);
  assert.deepEqual(holders[0].env, {
    SSH_PRIVATE_KEY: '${{ secrets.SSH_PRIVATE_KEY || secrets.VPS_SSH_PRIVATE_KEY }}',
    SSH_KNOWN_HOSTS: '${{ secrets.SSH_KNOWN_HOSTS }}',
    SSH_HOST: '${{ secrets.VPS_HOST }}',
    SSH_USER: "${{ secrets.VPS_USER || 'root' }}",
  });
  assert.equal(holders[0].run, 'bash tools/scripts/storage/database/hostinger.sh counts_reader');
});

test('workflow: the counts runner uses the read-only tunnel after it opens', () => {
  const connections = stepsUsing('hostinger.sh');
  const runners = stepsUsing('PROD_READONLY_DATABASE_URL');
  assert.equal(connections.length, 1);
  assert.equal(runners.length, 1);
  assert.ok(job.steps.indexOf(runners[0]) > job.steps.indexOf(connections[0]));
  assert.equal(
    runners[0].run,
    'PROD_READONLY_DATABASE_URL="$HOSTINGER_DB_URL" node tools/scripts/data-counts/run.mjs "$RUNNER_TEMP/counts.sql"',
  );
});

test('workflow: inputs reach the shell through env, never inline', () => {
  const runs = job.steps.map((step) => step.run ?? '').join('\n');
  assert.doesNotMatch(runs, /\$\{\{/);
});
