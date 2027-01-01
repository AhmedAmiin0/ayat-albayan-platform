// A scratch /opt/ayat-albayan-staging for roll.test.mjs: deploy/staging's scripts with a fake `docker` and `curl`
// (and a `sleep` that returns at once) that log every call and succeed (a container is «up» once `up -d` named it;
// `inspect` reports healthy). The worker handover (docs/09 «Worker handover»): `--scale
// ayat-worker=2` starts id-ayat-worker-new beside id-ayat-worker, the worker's lease label is
// FAKE_LEASE, `exec` (the /health lease ask) says held after FAKE_WAITS asks, and the running
// worker is current (image and config hash) only with FAKE_SAME. `name-<tag>` holds the image that
// ayat-api:<tag> names. As in Docker's containerd image store, an image no name holds is not found.
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = (p) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
export const ROLE_FILE = 'src/apps/api/src/config/role/app-role.ts';
const P = 'ayat-albayan-staging';
/** docker-compose.yml's services without a profile. */
export const SERVICES = [
  ...['ayat-redis', 'ayat-worker', 'ayat-pdf', 'ayat-lb'],
  ...['ayat-api-a', 'ayat-api-b', 'ayat-api-c', 'ayat-api-d'],
];

const DOCKER = `#!/bin/sh
echo "docker $*" >> "$FAKE/log"
printf '%s\\n' "$FAKE_FAIL" | while IFS= read -r bad; do [ -z "$bad" ] || case "$*" in *"$bad"*) exit 1 ;; esac; done || exit 1
last=""; for a in "$@"; do last=$a; done
case "$*" in
  *dist/scripts/row-check.js) cat > /dev/null
    n=$(($(cat "$FAKE/checks" 2>/dev/null || echo 0) + 1)); echo "$n" > "$FAKE/checks"
    [ "$n" -gt "$FAKE_REFUSALS" ] || exit 1 ;;
  "ps -aq --filter label=com.docker.compose.project=${P} --filter label=com.docker.compose.service="*)
    svc=\${last##*=}; [ ! -f "$FAKE/up-$svc" ] || echo "id-$svc" ;;
  "compose -p ${P} ps -q "*)
    [ ! -f "$FAKE/up-$last" ] || echo "id-$last"; [ ! -f "$FAKE/more-$last" ] || cat "$FAKE/more-$last" ;;
  "compose -p ${P} up -d --no-deps --no-recreate --scale "*) echo "id-$last-new" >> "$FAKE/more-$last" ;;
  "compose -p ${P} up -d --no-deps"*) touch "$FAKE/up-$last" ;;
  "compose -p ${P} build"*) eval "$FAKE_ON_BUILD"
    if [ -n "$FAKE_SAME" ]; then echo img-old; else echo img-new; fi > "$FAKE/name-staging" ;;
  "tag ayat-api:"*) cp "$FAKE/name-\${2#*:}" "$FAKE/name-\${3#*:}" || exit 1 ;;
  "tag "*) grep -qx "$2" "$FAKE"/name-* || { echo "No such image: $2" >&2; exit 1; }
    echo "$2" > "$FAKE/name-\${3#*:}" ;;
  "image rm "*) rm "$FAKE/name-\${3#*:}" || exit 1 ;;
  "compose -p ${P} up -d") touch "$FAKE/up-ayat-api" ;;
  *ayat.worker-lease*) echo "$FAKE_LEASE" ;;
  *com.docker.compose.config-hash*)
    if [ -n "$FAKE_SAME" ]; then echo hash; else echo hash-old; fi ;;
  "compose -p ${P} config --services") printf '%s\\n' "$FAKE_SERVICES" ;;
  "compose -p ${P} config --hash "*) echo "$last hash" ;;
  "image inspect "*) cat "$FAKE/name-staging" || exit 1 ;;
  "inspect -f {{.Image}} "*) echo img-old ;;
  "inspect "*) echo healthy ;;
  "exec "*) n=$(($(cat "$FAKE/execs" 2>/dev/null || echo 0) + 1)); echo "$n" > "$FAKE/execs"
    [ "$n" -gt "\${FAKE_WAITS:-0}" ] || exit 1 ;;
esac
exit 0
`;

/** The fake commands, and the state of a server where the services in `up` run. */
function writeFakes(fake, up) {
  for (const s of up) writeFileSync(join(fake, `up-${s}`), '');
  if (up.length > 0) writeFileSync(join(fake, 'name-staging'), 'img-old\n');
  writeFileSync(join(fake, 'bin/docker'), DOCKER);
  writeFileSync(join(fake, 'bin/curl'), '#!/bin/sh\necho "curl $*" >> "$FAKE/log"\n');
  // healthy()'s 90 waits of 2 s, at once: a container that never gets healthy fails in a moment, not 3 minutes.
  writeFileSync(join(fake, 'bin/sleep'), '#!/bin/sh\necho "$*" >> "$FAKE/sleeps"\n');
  for (const b of ['docker', 'curl', 'sleep']) chmodSync(join(fake, 'bin', b), 0o755);
}

/** What the run left: a snapshot, because the folder is gone once `run` returns. */
function outcome(dir, fake) {
  const lines = (f) => (existsSync(join(fake, f)) ? readFileSync(join(fake, f), 'utf8').trim().split('\n') : []);
  const [log, sleeps] = ['log', 'sleeps'].map(lines);
  const names = Object.fromEntries(['staging', 'before'].map((n) => [n, lines(`name-${n}`)[0]]));
  const after = new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => !join(e.parentPath, e.name).startsWith(fake))
      .map((e) => [relative(dir, join(e.parentPath, e.name)), e.isFile() ? readFileSync(join(e.parentPath, e.name), 'utf8') : '']),
  );
  const has = (p) => after.has(p);
  const text = (p) => after.get(p) ?? null;
  return { log, sleeps, names, has, text };
}

/**
 * Runs `script` (roll.sh or rollback.sh) in a scratch folder. `up`: services already running; `files`: extra
 * files (path → text); `fail`: substrings of docker calls that fail; `lease`: the running
 * worker's ayat.worker-lease label ('' = code from before the worker lease); `same`: the running
 * worker already has this image and compose definition; `waits`: lease asks answered «waiting»
 * before «held»; `refusals`: row checks refused before one passes; `onBuild`: shell the build runs
 * first; `optional`: services whose profile is on. Returns the exit code, output, call log, the
 * pauses asked of `sleep`, the image each ayat-api name holds and which files exist afterwards.
 */
export function run(
  script,
  {
    args = [],
    up = [],
    files = {},
    fail = [],
    roles = true,
    lease = '1',
    same = false,
    waits = 0,
    refusals = 0,
    onBuild = '',
    optional = [],
  } = {},
) {
  const dir = mkdtempSync(join(tmpdir(), 'roll-'));
  try {
    for (const f of ['roll.sh', 'rollback.sh']) copyFileSync(root(`deploy/staging/${f}`), join(dir, f));
    mkdirSync(join(dir, 'lb'));
    writeFileSync(join(dir, 'lb/Caddyfile'), ':8080 {}\n');
    if (roles) {
      mkdirSync(join(dir, 'src/apps/api/src/config/role'), { recursive: true });
      writeFileSync(join(dir, ROLE_FILE), '');
    }
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(join(dir, path, '..'), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    const fake = join(dir, '.fake');
    mkdirSync(join(fake, 'bin'), { recursive: true });
    writeFakes(fake, up);
    const env = { ...process.env, FAKE: fake, FAKE_FAIL: fail.join('\n'), FAKE_LEASE: lease, FAKE_SAME: same ? '1' : '', FAKE_WAITS: String(waits), FAKE_REFUSALS: String(refusals), PATH: `${join(fake, 'bin')}:${process.env.PATH}` };
    Object.assign(env, { FAKE_ON_BUILD: onBuild, FAKE_SERVICES: [...SERVICES, ...optional].join('\n') });
    let out = '';
    let code = 0;
    try {
      out = execFileSync('sh', [join(dir, script), ...args], { env, stdio: 'pipe' }).toString();
    } catch (e) {
      code = e.status;
      out = `${e.stdout}${e.stderr}`;
    }
    return { code, out, ...outcome(dir, fake) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Index of the first logged call containing `part` (-1 when none). */
export const at = (log, part) => log.findIndex((l) => l.includes(part));
