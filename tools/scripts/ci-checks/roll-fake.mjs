// A scratch /opt/ayat-albayan-staging for roll.test.mjs: deploy/staging's scripts with a fake `docker` and `curl`
// (and a `sleep` that returns at once) that log every call and succeed (a container is «up» once `up -d` named it;
// `inspect` reports healthy). The worker handover (docs/09 «Worker handover»): `--scale
// ayat-worker=2` starts id-ayat-worker-new beside id-ayat-worker, the worker's lease label is
// FAKE_LEASE, `exec` (the /health lease ask) says held after FAKE_WAITS asks, and the running
// worker is current (image and config hash) only with FAKE_SAME.
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = (p) => fileURLToPath(new URL(`../../../${p}`, import.meta.url));
export const ROLE_FILE = 'src/apps/api/src/config/role/app-role.ts';
const P = 'ayat-albayan-staging';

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
  "compose -p ${P} up -d") touch "$FAKE/up-ayat-api" ;;
  *ayat.worker-lease*) echo "$FAKE_LEASE" ;;
  *com.docker.compose.config-hash*) echo hash ;;
  "compose -p ${P} config --hash "*) echo "$last hash" ;;
  "image inspect "*) echo img ;;
  "inspect -f {{.Image}} "*) if [ -n "$FAKE_SAME" ]; then echo img; else echo img-old; fi ;;
  "inspect "*) echo healthy ;;
  "exec "*) n=$(($(cat "$FAKE/execs" 2>/dev/null || echo 0) + 1)); echo "$n" > "$FAKE/execs"
    [ "$n" -gt "\${FAKE_WAITS:-0}" ] || exit 1 ;;
esac
exit 0
`;

/**
 * Runs `script` (roll.sh or rollback.sh) in a scratch folder. `up`: services already running; `files`: extra
 * files (path → text); `fail`: substrings of docker calls that fail; `lease`: the running
 * worker's ayat.worker-lease label ('' = code from before the worker lease); `same`: the running
 * worker already has this image and compose definition; `waits`: lease asks answered «waiting»
 * before «held»; `refusals`: row checks refused before one passes. Returns the exit code, output,
 * call log, the pauses asked of `sleep` and which files exist afterwards.
 */
export function run(
  script,
  { args = [], up = [], files = {}, fail = [], roles = true, lease = '1', same = false, waits = 0, refusals = 0 } = {},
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
    for (const s of up) writeFileSync(join(fake, `up-${s}`), '');
    writeFileSync(join(fake, 'bin/docker'), DOCKER);
    writeFileSync(join(fake, 'bin/curl'), '#!/bin/sh\necho "curl $*" >> "$FAKE/log"\n');
    // healthy()'s 90 waits of 2 s, at once: a container that never gets healthy fails in a moment, not 3 minutes.
    writeFileSync(join(fake, 'bin/sleep'), '#!/bin/sh\necho "$*" >> "$FAKE/sleeps"\n');
    for (const b of ['docker', 'curl', 'sleep']) chmodSync(join(fake, 'bin', b), 0o755);
    const env = { ...process.env, FAKE: fake, FAKE_FAIL: fail.join('\n'), FAKE_LEASE: lease, FAKE_SAME: same ? '1' : '', FAKE_WAITS: String(waits), FAKE_REFUSALS: String(refusals), PATH: `${join(fake, 'bin')}:${process.env.PATH}` };
    let out = '';
    let code = 0;
    try {
      out = execFileSync('sh', [join(dir, script), ...args], { env, stdio: 'pipe' }).toString();
    } catch (e) {
      code = e.status;
      out = `${e.stdout}${e.stderr}`;
    }
    const lines = (f) => (existsSync(join(fake, f)) ? readFileSync(join(fake, f), 'utf8').trim().split('\n') : []);
    const [log, sleeps] = ['log', 'sleeps'].map(lines);
    // A snapshot: the folder is gone once this returns.
    const after = new Map(
      readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => !join(e.parentPath, e.name).startsWith(fake))
        .map((e) => [relative(dir, join(e.parentPath, e.name)), e.isFile() ? readFileSync(join(e.parentPath, e.name), 'utf8') : '']),
    );
    const has = (p) => after.has(p);
    const text = (p) => after.get(p) ?? null;
    return { code, out, log, sleeps, has, text };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Index of the first logged call containing `part` (-1 when none). */
export const at = (log, part) => log.findIndex((l) => l.includes(part));
