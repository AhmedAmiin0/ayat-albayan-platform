// Guards for ayat-minio, the object storage of every new file (docs/45-minio-storage.md): off
// until the owner sets the profile, never on the host network, never the app's .env secrets,
// never MinIO's default credentials.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { caddy, compose, composePath, root, services } from './compose.fixture.mjs';

const composeText = readFileSync(composePath, 'utf8');
const minio = services['ayat-minio'];
const init = services['ayat-minio-init'];
const initSh = readFileSync(root('deploy/staging/minio/init.sh'), 'utf8');
const backupSh = readFileSync(root('deploy/staging/minio/backup.sh'), 'utf8');
const BUCKETS = 'reports report-attachments receipts invoices wa-media recordings avatars channel-media lesson-resources lesson-books staff-papers';
// MinIO stopped publishing images (Docker Hub repos deleted 2026-09); Chainguard rebuilds it from
// source. Pinned by digest: its free tier tags only :latest, which must never reach a deploy.
const PINNED = /^cgr\.dev\/chainguard\/minio@sha256:[0-9a-f]{64}$/;

test('both behind the minio profile: merging never starts them on a server whose .env is not ready', () => {
  assert.deepEqual(minio.profiles, ['minio']);
  assert.deepEqual(init.profiles, ['minio']);
});

test('one image pinned by digest for the server, the init and the backup (it ships mc)', () => {
  assert.match(minio.image, PINNED);
  assert.equal(init.image, minio.image, 'the init runs mc from the same image');
  assert.equal(/^MC_IMAGE=(.+)$/m.exec(backupSh)?.[1], minio.image, 'the backup uses the same image');
});

test('internal only: no host network; the console only on the host loopback (SSH tunnel)', () => {
  for (const s of [minio, init]) assert.equal(s.network_mode, undefined);
  assert.equal(init.ports, undefined);
  // The web console, reachable only through `ssh -L 9001:127.0.0.1:9001`.
  assert.equal(minio.environment.MINIO_BROWSER, 'on');
  assert.deepEqual(minio.ports, ['127.0.0.1:9001:9001']);
  assert.match(minio.command.join('\n'), /exec minio server \/data --console-address :9001/);
});

test("the keys in minio.env, read by the two MinIO services only, never through the app's .env", () => {
  // Optional: the file still parses on a server without minio.env (the start guard then refuses).
  for (const s of [minio, init])
    assert.deepEqual(s.env_file, [{ path: './minio.env', required: false }]);
  // Never interpolated from .env (the app's env_file): no root password in an API container.
  assert.doesNotMatch(composeText, /\$\{MINIO_(ROOT|APP)_/);
  assert.deepEqual(Object.keys(minio.environment).sort(), ['GOMEMLIMIT', 'MINIO_BROWSER']);
  assert.deepEqual(init.environment, { MINIO_BUCKET_PREFIX: '${MINIO_BUCKET_PREFIX:-}' });
  for (const [name, s] of Object.entries(services)) {
    if (name.startsWith('ayat-minio')) continue;
    assert.ok(!JSON.stringify(s.env_file ?? '').includes('minio.env'), name);
    assert.ok(!Object.keys(s.environment ?? {}).some((k) => k.startsWith('MINIO_')), name);
  }
  assert.doesNotMatch(JSON.stringify([minio, init]), /minioadmin/);
});

test('refuses to start without real root credentials (never the default)', () => {
  assert.deepEqual(minio.entrypoint, ['/bin/sh', '-c']);
  const script = minio.command.join('\n');
  assert.match(script, /"\$\$\{#MINIO_ROOT_PASSWORD\}" -ge 16/);
  assert.match(script, /"\$\$\{#MINIO_ROOT_USER\}" -ge 3/);
  assert.match(script, /exit 1/);
  assert.match(script, /exec minio server \/data --console-address :9001\s*$/);
});

test('its data on a named volume, a health check, rotated logs, 512 MB', () => {
  assert.deepEqual(minio.volumes, ['minio-data:/data']);
  assert.ok(Object.hasOwn(compose.volumes, 'minio-data'), 'a named volume, not a host path');
  assert.deepEqual(minio.healthcheck.test, ['CMD', 'mc', 'ready', 'local']);
  assert.equal(minio.restart, 'unless-stopped');
  assert.equal(minio.deploy.resources.limits.memory, '512M');
  assert.equal(minio.logging.driver, 'json-file');
});

test('init: one shot, after MinIO, its script read-only from the shipped checkout', () => {
  assert.equal(init.restart, 'no');
  assert.equal(init.deploy.resources.limits.memory, '192M');
  // service_started, not service_healthy: a MinIO that will not start must never fail roll.sh's
  // last `up -d`.
  assert.deepEqual(init.depends_on, { 'ayat-minio': { condition: 'service_started' } });
  assert.deepEqual(init.entrypoint, ['/bin/sh', '/ayat-minio/init.sh']);
  assert.deepEqual(init.volumes, ['./src/deploy/staging/minio:/ayat-minio:ro']);
});

test('init.sh: private buckets, an app user limited to object calls, refuses weak keys', () => {
  assert.ok(initSh.includes(`BUCKETS="${BUCKETS}"`));
  const backedUp = BUCKETS.replace(' recordings', '').replace(' staff-papers', '');
  assert.ok(backupSh.includes(`BUCKETS="${backedUp}"`), 'all but recordings and staff papers');
  assert.match(initSh, /PREFIX="\$\{MINIO_BUCKET_PREFIX:-\}"/);
  assert.match(initSh, /mc mb --ignore-existing "\$ALIAS\/\$PREFIX\$b"/);
  assert.match(initSh, /mc anonymous set none "\$ALIAS\/\$PREFIX\$b"/);
  assert.match(initSh, /\[ "\$\{#MINIO_ROOT_PASSWORD\}" -ge 16 \] \|\| fail/);
  assert.match(initSh, /\[ "\$\{#MINIO_APP_SECRET_KEY\}" -ge 16 \]/);
  // The root password via MC_HOST_* (environment), never `mc alias set` on a command line.
  assert.match(
    initSh,
    /export "MC_HOST_\$ALIAS=http:\/\/\$MINIO_ROOT_USER:\$MINIO_ROOT_PASSWORD@ayat-minio:9000"/,
  );
  assert.doesNotMatch(initSh, /mc alias set/);
  const actions = [...initSh.matchAll(/"(s3:\w+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(actions, [
    's3:DeleteObject',
    's3:GetBucketLocation',
    's3:GetObject',
    's3:ListBucket',
    's3:PutObject',
  ]);
  assert.doesNotMatch(initSh, /s3:\*|"\*"|consoleAdmin|readwrite/);
  assert.match(
    initSh,
    /mc admin policy attach "\$ALIAS" "\$POLICY" --user "\$MINIO_APP_ACCESS_KEY"/,
  );
});

test('the backup reads with the app keys, never root, and touches only this project', () => {
  assert.doesNotMatch(backupSh, /MINIO_ROOT_/);
  assert.match(backupSh, /NETWORK=ayat-albayan-staging_default/);
  assert.match(backupSh, /\$\(val minio\.env MINIO_APP_SECRET_KEY\)/);
  assert.match(backupSh, /-e MC_HOST_ayat /);
  assert.doesNotMatch(backupSh, /mc alias set/);
  assert.doesNotMatch(
    backupSh,
    /mc mirror[^\n]*--remove|docker (system|volume) prune|\/opt\/wacrm\//,
  );
});

test('ayat-lb: files.ayatalbayan.com → ayat-minio:9000 after the API site, admin routes closed, safe headers', () => {
  const at = caddy.indexOf('http://files.ayatalbayan.com:8080 {');
  assert.ok(at > caddy.indexOf(':8080 {'), 'the API catch-all site stays first');
  const site = caddy.slice(at);
  assert.match(site, /reverse_proxy ayat-minio:9000 \{/);
  assert.match(site, /header_down X-Content-Type-Options nosniff/);
  assert.match(site, /header_down Referrer-Policy no-referrer/);
  assert.match(site, /header_down Content-Security-Policy "default-src 'none';[^"]*"/);
  assert.match(
    site,
    /path \/minio\/\*\n\s*not path \/minio\/health\/\*\n\s*\}\n\s*respond @minio_internal 404/,
  );
  assert.ok(site.indexOf('respond @minio_internal 404') < site.indexOf('reverse_proxy'));
  // The Host header is what MinIO checks the signature against: never rewritten.
  assert.doesNotMatch(site, /header_up\s+Host/);
  // The outer wall above the API's own caps (25 MiB at most) and LiveKit's multipart parts.
  assert.match(site, /request_body \{\n\s*max_size 64MB\n\s*\}/);
  assert.ok(site.indexOf('max_size 64MB') < site.indexOf('reverse_proxy'));
});
