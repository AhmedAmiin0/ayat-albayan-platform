import { createHmac } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { createHttp } from '@/common/infra/http/http';
import type { HttpFailure } from '@/common/infra/http/failure';
import { loadEnv } from '@/config/env/env';
import { kickSecrets } from '@/config/env/env.supabase';
import { appRole, peerUrls, workerUrl } from './app-role';
import { kickQueryOf, type KickOptions } from './kick-options';
import { safeEqual } from '@/common/infra/crypto/safe-equal';

/** The longest a request waits: the kick's 202, or with `wait` (Outbox.send) the worker's pass. */
const KICK_TIMEOUT_MS = 30_000;
export const INTERNAL_HEADER = 'x-ab-internal';

const log = new Logger('WorkerKick');

const tokenOf = (secret: string): string =>
  createHmac('sha256', secret).update('ab-worker-kick').digest('base64url');

/** Proof that a kick comes from an API copy: an HMAC of a secret both read from the same .env. */
export const internalToken = (): string => tokenOf(kickSecrets(loadEnv())[0]);

/** Any of the secrets counts: during a roll an old copy still signs with the service-role key. */
export const validInternalToken = (given: string | undefined): boolean =>
  kickSecrets(loadEnv()).some((secret) => safeEqual(given ?? '', tokenOf(secret)));

/** The peer route: an API copy's own config reload (jobs.controller), served on API copies too. */
export const PEER_RELOAD_PATH = '/internal/jobs/config-reload/here';

type KickQuery = Record<string, string | undefined>;

const failed = (f: HttpFailure): Error => new Error(`${f.where}: ${f.kind}`);
const ok = (status: number): boolean => status >= 200 && status < 300;

/** The internal route's client: 30 s, redirects followed (fetch's default). */
const internalHttp = (url: string) =>
  createHttp({
    name: 'internal',
    base: () => url,
    headers: () => Promise.resolve({}),
    timeoutMs: KICK_TIMEOUT_MS,
    redirect: 'follow',
    errorBody: 'omit',
    errors: { default: failed },
  });

/** One authenticated POST to an internal route. Never throws: a refused or slow target is only logged. */
async function postInternal(url: string, what: string, query?: KickQuery): Promise<void> {
  try {
    // The token first: an env read that fails is logged with its own message, as before.
    const headers = { [INTERNAL_HEADER]: internalToken() };
    const status = await internalHttp(url).status({ path: '', method: 'POST', headers, query });
    if (!ok(status)) log.warn(`${what}: answered ${status}, left for its next poll`);
  } catch (e) {
    log.warn(`${what}: failed (${e instanceof Error ? e.message : String(e)}), left for its next poll`);
  }
}

/**
 * «Run now» from an `api` process: asks the worker to kick the job (its `lane`). The worker answers
 * 202 at once; with `wait` it answers once the pass is done (docs/42 42-8). Never throws (as a local
 * kick): no WORKER_URL, a refused or slow worker only means the job's own poll picks it up.
 */
export async function kickWorker(name: string, options: KickOptions = {}): Promise<void> {
  const base = workerUrl();
  if (!base) {
    log.warn(`${name}: no WORKER_URL, left for the worker's next poll`);
    return;
  }
  const url = `${base}/internal/jobs/${encodeURIComponent(name)}/kick`;
  await postInternal(url, `${name}: worker kick`, kickQueryOf(options));
}

/**
 * After an admin save in an `api` process (which reloaded its own config already): the worker reloads
 * its copy too (ConfigReloadJob), and so does every other API copy (PEER_URLS), so no cache waits for its
 * own refresh. Not awaited: the save never waits on a busy worker (a PDF render), and nothing here
 * throws. Elsewhere a no-op: `all` is one process, a `worker` serves no saves.
 */
export function kickConfigReload(): void {
  if (appRole() !== 'api') return;
  void kickWorker('config-reload');
  for (const peer of peerUrls()) void postInternal(`${peer}${PEER_RELOAD_PATH}`, `config-reload: peer ${peer}`);
}
