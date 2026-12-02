// What did staging last receive? Used by deploy-staging.yml «plan» (GitHub API, actions: read, no
// secret).
//   migrate_base  the newest green deploy-staging run whose «deploy» job passed and that did not
//                 skip migrations: run-name «deploy-staging <sha>» with no marker (env-only or
//                 no-migrate)
//   code_base     the newest green deploy-staging run that shipped code (no «env-only» marker)
//   ota_base      the commit of the newest green mobile run that shipped an OTA to preview
//                 (run-name «mobile ota-update preview» / «mobile both preview»); empty if
//                 none is known
//   family_ota_base / family_build_base  the commits of the newest green family app preview OTA /
//                 preview build (run-name «mobile <action> family-preview», lane L06)
// An empty value means «unknown»: the workflow then fails safe (the gated migrate job runs; no
// OTA). Usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=o/r node tools/scripts/env/deploy-baseline.mjs →
// key=value lines
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { httpJson } from '../http/http-json.mjs';

const SHA = /^[0-9a-f]{40}$/;

/**
 * «deploy-staging <sha>[ env-only| no-migrate]» → { sha, marker }; anything else (old runs) → null.
 */
export function parseDeployTitle(title) {
  const m = /^deploy-staging ([0-9a-f]{40})(?: (env-only|no-migrate))?$/.exec(String(title ?? ''));
  return m ? { sha: m[1], marker: m[2] ?? '' } : null;
}

const onDevelop = (run) => run.head_branch === 'develop' && run.conclusion === 'success';

/** The title of a green develop run that shipped code; null for env-only and untrusted runs. */
function shippedTitle(run) {
  const t = parseDeployTitle(run.display_title);
  return onDevelop(run) && t?.marker !== 'env-only' ? t : null;
}

const bothFound = (out) => Boolean(out.migrate_base && out.code_base);

/**
 * Newest first. `deployed(run)` says whether the run's «deploy» job passed (a green run can have
 * skipped it, e.g. no SSH key yet). Old runs without a sha in their title are never trusted.
 */
export async function pickDeployBases(runs, deployed) {
  const out = { migrate_base: '', code_base: '' };
  for (const run of runs) {
    if (bothFound(out)) break;
    const t = shippedTitle(run);
    if (!t || !(await deployed(run))) continue;
    out.code_base ||= t.sha;
    if (t.marker === '') out.migrate_base ||= t.sha;
  }
  return out;
}

/**
 * The commit the newest green preview OTA was built from (a dispatch run's head_sha is that
 * commit).
 */
export function pickOtaBase(runs) {
  const run = runs.find(
    (r) => onDevelop(r) && /^mobile (ota-update|both) preview$/.test(String(r.display_title)),
  );
  return run && SHA.test(run.head_sha) ? run.head_sha : '';
}

const familyRun = (action) => (r) =>
  onDevelop(r) &&
  new RegExp(`^mobile (${action}|both) family-preview$`).test(String(r.display_title));
const shaOf = (run) => (run && SHA.test(run.head_sha) ? run.head_sha : '');

/** The family app's own bases: its newest green preview OTA and its newest green preview build. */
export const pickFamilyBases = (runs) => ({
  family_ota_base: shaOf(runs.find(familyRun('ota-update'))),
  family_build_base: shaOf(runs.find(familyRun('build-android-apk'))),
});

const runsSchema = z
  .looseObject({
    workflow_runs: z
      .array(
        z.looseObject({
          id: z.number(),
          run_attempt: z.number(),
          display_title: z.string().nullish(),
          head_branch: z.string().nullish(),
          head_sha: z.string().nullish(),
          conclusion: z.string().nullish(),
        }),
      )
      .optional(),
  })
  .transform((b) => b.workflow_runs ?? []);

const jobsSchema = z
  .looseObject({
    jobs: z.array(z.looseObject({ name: z.string(), conclusion: z.string().nullish() })).optional(),
  })
  .transform((b) => b.jobs ?? []);

/** `(path, schema) => body` on this repo's GitHub REST API; `send` is the test seam. */
export function githubApi(env, send) {
  const base = env['GITHUB_API_URL'] || 'https://api.github.com';
  const headers = {
    authorization: `Bearer ${env['GITHUB_TOKEN']}`,
    accept: 'application/vnd.github+json',
  };
  const profile = { name: 'GitHub API', headers, fetch: send };
  return (path, schema) =>
    httpJson(profile, { url: `${base}/repos/${env['GITHUB_REPOSITORY']}${path}`, schema });
}

/** The green develop runs of one workflow, newest first. */
export const greenRuns = (api, file) =>
  api(`/actions/workflows/${file}/runs?branch=develop&status=success&per_page=100`, runsSchema);

/** Whether the run's «deploy» job passed in its latest attempt. */
export async function deployJobPassed(api, run) {
  const path = `/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`;
  const jobs = await api(path, jobsSchema);
  return jobs.some((j) => j.name === 'deploy' && j.conclusion === 'success');
}

async function main() {
  const api = githubApi(process.env);
  const runs = await greenRuns(api, 'deploy-staging.yml');
  const out = await pickDeployBases(runs, (run) => deployJobPassed(api, run));
  const mobile = await greenRuns(api, 'mobile.yml');
  Object.assign(out, { ota_base: pickOtaBase(mobile) }, pickFamilyBases(mobile));
  for (const [k, v] of Object.entries(out)) console.log(`${k}=${v}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    // Unknown, not wrong: every value stays empty and the workflow takes the safe path.
    console.error(`::warning::deploy baseline unknown: ${e.message}`);
    console.log('migrate_base=\ncode_base=\nota_base=\nfamily_ota_base=\nfamily_build_base=');
  });
}
