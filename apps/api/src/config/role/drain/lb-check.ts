import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { DrainState } from './drain.types';

/** Sent only by ayat-lb's active health check (deploy/staging/lb/Caddyfile, health_headers). */
export const LB_CHECK_HEADER = 'x-ab-lb-check';

interface Probe {
  draining: boolean;
  url: string;
  check: string | string[] | undefined;
}

/**
 * Only the load balancer's own check hears that this copy drains: Docker, the deploy gate, the
 * apps' maintenance screen and monitors keep their 200 while the process serves. A header, not a
 * new path: old code behind this Caddyfile (a rollback) ignores the header and answers 200, where a
 * new path would 404 and take every copy out of the pool.
 */
export const answersDraining = ({ draining, url, check }: Probe): boolean =>
  draining && check === '1' && url.split('?')[0] === '/health';

/** One onRequest hook, before any guard or handler, as the role filter (role-http.ts). */
export function registerLbCheck(app: NestFastifyApplication, state: DrainState): void {
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRequest', (req, reply, done) => {
      const check = req.headers[LB_CHECK_HEADER];
      if (!answersDraining({ draining: state.draining, url: req.url, check })) {
        done();
        return;
      }
      void reply.code(503).send({ code: 'draining', message: 'draining' });
    });
}
