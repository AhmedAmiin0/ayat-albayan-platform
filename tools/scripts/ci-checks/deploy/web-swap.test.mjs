// deploy-staging «Upload the web app» / «Upload the family web app» (docs/09 «Web swap»): a page
// opened before a deploy keeps finding its hashed chunks, a carried file goes 7 days after its
// build was replaced, and <dir>.old stays the complete previous build. Runs the steps' own scripts
// with an ssh that runs the command here, against a scratch server folder.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const workflow = fs.readFileSync(join(root, '.github/workflows/deploy-staging.yml'), 'utf8');
const steps = parse(workflow).jobs.deploy.steps;
const DAY = 86_400_000;
const STAFF = { app: 'staff-web', step: 'Upload the web app (atomic swap)' };
const FAMILY = { app: 'family-web', step: 'Upload the family web app (atomic swap)' };

const ageFile = (path, days) => {
  const at = new Date(Date.now() - days * DAY);
  fs.utimesSync(path, at, at);
};

/** Writes `files` (path → text, or [text, age in days]) under `dir`. */
function put(dir, files) {
  for (const [path, spec] of Object.entries(files)) {
    const [text, days = 0] = [spec].flat();
    fs.mkdirSync(dirname(join(dir, path)), { recursive: true });
    fs.writeFileSync(join(dir, path), text);
    ageFile(join(dir, path), days);
  }
}

/** A runner checkout and a server folder; `deploy` builds `dist` and runs the step's script. */
function server() {
  const base = fs.mkdtempSync(join(tmpdir(), 'web-swap-'));
  const [repo, dest, bin] = ['repo', 'dest', 'bin'].map((d) => join(base, d));
  const script = 'deploy/staging/web-swap.sh';
  fs.mkdirSync(join(repo, 'deploy/staging'), { recursive: true });
  fs.copyFileSync(join(root, script), join(repo, script));
  fs.mkdirSync(dest);
  fs.mkdirSync(bin);
  fs.writeFileSync(join(bin, 'ssh'), '#!/bin/sh\nshift\nexec sh -c "$*"\n');
  fs.chmodSync(join(bin, 'ssh'), 0o755);
  const env = { ...process.env, DEST: dest, PATH: `${bin}:${process.env.PATH}` };
  const at = (p) => join(dest, p);
  return {
    at,
    put: (files) => put(dest, files),
    age: (p, days) => ageFile(at(p), days),
    deploy(dist, { app, step } = STAFF) {
      fs.rmSync(join(repo, 'apps'), { recursive: true, force: true });
      put(join(repo, `apps/${app}/dist`), dist);
      const run = steps.find((s) => s.name === step).run;
      execFileSync('bash', ['-eo', 'pipefail', '-c', run], { cwd: repo, env, stdio: 'pipe' });
    },
    read: (p) => (fs.existsSync(at(p)) ? fs.readFileSync(at(p), 'utf8') : null),
    days: (p) => (Date.now() - fs.statSync(at(p)).mtimeMs) / DAY,
  };
}

test('first deploy: the build is served, nothing is left beside it', () => {
  const s = server();
  s.deploy({ 'index.html': 'v1', 'assets/a1.js': 'a1' });
  assert.equal(s.read('web/index.html'), 'v1');
  assert.equal(s.read('web/assets/a1.js'), 'a1');
  assert.ok(!fs.existsSync(s.at('web.old')) && !fs.existsSync(s.at('web.new')));
});

test('an open page of the replaced build still finds its chunks; index.html is the new one', () => {
  const s = server();
  s.deploy({ 'index.html': 'v1', 'assets/a1.js': 'a1', 'assets/same.js': 'old' });
  s.deploy({ 'index.html': 'v2', 'assets/a2.js': 'a2', 'assets/same.js': 'new' });
  assert.equal(s.read('web/index.html'), 'v2');
  assert.equal(s.read('web/assets/a2.js'), 'a2');
  assert.equal(s.read('web/assets/a1.js'), 'a1', 'carried');
  const inode = (p) => fs.statSync(s.at(p)).ino;
  assert.equal(inode('web/assets/a1.js'), inode('web.old/assets/a1.js'), 'a hard link, not a copy');
  assert.equal(s.read('web/assets/same.js'), 'new', 'never over a file of the new build');
  const old = ['index.html', 'assets/a1.js', 'assets/same.js'].map((p) => s.read(`web.old/${p}`));
  assert.deepEqual(old, ['v1', 'a1', 'old'], 'web.old: the previous build, complete');
  assert.equal(s.read('web.old/assets/a2.js'), null);
});

test('a carried file ages from the deploy that replaced its build and goes after 7 days', () => {
  const s = server();
  s.deploy({ 'index.html': 'v1', 'assets/gone.js': 'g' });
  s.deploy({ 'index.html': 'v2', 'assets/kept.js': 'k' });
  s.age('web/assets/gone.js', 8);
  // A build that then stays live for a month: its own files keep tar's (the build's) old mtime.
  s.deploy({ 'index.html': 'v3', 'assets/month.js': ['m', 30] });
  assert.equal(s.read('web/assets/month.js'), 'm', 'the new build: never dropped, any mtime');
  assert.equal(s.read('web/assets/gone.js'), null, 'replaced 8 days ago: dropped');
  s.age('web/assets/kept.js', 3);
  s.deploy({ 'index.html': 'v4', 'assets/a4.js': 'a4' });
  assert.equal(s.read('web/assets/month.js'), 'm', 'replaced just now: carried');
  assert.ok(s.days('web/assets/month.js') < 1, 'its age starts with this deploy');
  assert.equal(s.read('web/assets/kept.js'), 'k');
  assert.ok(s.days('web/assets/kept.js') > 2.9, 'a file carried before keeps its age');
});

test('a live build swapped in before this script: all its files are carried, aged from now', () => {
  const s = server();
  s.put({ 'web/index.html': 'v1', 'web/assets/old.js': ['o', 30] });
  s.deploy({ 'index.html': 'v2', 'assets/a2.js': 'a2' });
  assert.equal(s.read('web/assets/old.js'), 'o');
  assert.ok(s.days('web/assets/old.js') < 1);
});

test('the family app is swapped the same way, in its own folder', () => {
  const s = server();
  s.deploy({ 'index.html': 'f1', 'assets/f1.js': 'f1' }, FAMILY);
  s.deploy({ 'index.html': 'f2', 'assets/f2.js': 'f2' }, FAMILY);
  const served = ['index.html', 'assets/f1.js', 'assets/f2.js'].map((p) => s.read(`family/${p}`));
  assert.deepEqual(served, ['f2', 'f1', 'f2']);
  assert.equal(s.read('family.old/index.html'), 'f1');
  assert.ok(!fs.existsSync(s.at('web')), 'the staff folder is not touched');
});

test('every served file stays readable by the host Caddy, carried ones included', () => {
  const s = server();
  s.deploy({ 'index.html': 'v1', 'assets/a1.js': 'a1' });
  s.deploy({ 'index.html': 'v2', 'assets/a2.js': 'a2' });
  for (const p of ['web', 'web/assets', 'web/index.html', 'web/assets/a1.js', 'web/assets/a2.js'])
    assert.ok(fs.statSync(s.at(p)).mode & 0o004, `${p} is world-readable`);
});
