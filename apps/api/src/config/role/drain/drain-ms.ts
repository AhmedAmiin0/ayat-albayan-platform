import { z } from 'zod';
import { blankIsUnset } from '@/config/env/env.blank';
import type { AppRole } from '@/config/role/app-role';
import { SHUTDOWN_BOUND_MS } from '@/common/jobs/shutdown';

/** stop_grace_period of the app services (deploy/staging/docker-compose.yml). */
const STOP_GRACE_MS = 30_000;

/**
 * The drain and app.close() end inside the grace: the close may wait SHUTDOWN_BOUND_MS for a job's
 * run in flight, and one second is left for the HTTP server and the exit (30 - 20 - 1 = 9 s).
 */
export const DRAIN_MAX_MS = STOP_GRACE_MS - SHUTDOWN_BOUND_MS - 1_000;

/** ayat-lb checks every 2 s and drops a copy after 2 failed checks (about 4 s); then a margin. */
const API_DRAIN_MS = 8_000;

const drainSchema = z.preprocess(
  blankIsUnset,
  z.coerce.number().int().min(0).max(DRAIN_MAX_MS).optional(),
);

/** Only an `api` copy has a load balancer in front that must stop sending to it first. */
const behindBalancer = (role: AppRole): boolean => role === 'api';

/** SHUTDOWN_DRAIN_MS when set; else 8 s behind the load balancer, 0 elsewhere (tests, e2e, dev). */
export function drainMs(role: AppRole, source: NodeJS.ProcessEnv = process.env): number {
  return drainSchema.parse(source.SHUTDOWN_DRAIN_MS) ?? (behindBalancer(role) ? API_DRAIN_MS : 0);
}
