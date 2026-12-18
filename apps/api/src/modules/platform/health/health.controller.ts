import type { RouteResult } from '@ab/core';
import { Controller } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { StorageHealth } from '@/common/storage/probe';
import { appRole, takesLease } from '@/config/role/app-role';
import { jobGate } from '@/config/role/background-job';
import { healthRoutes as routes } from './health.routes';

type Lease = RouteResult<typeof routes.health>['lease'];

const leaseState = (): Lease => (jobGate.isOpen ? 'held' : 'waiting');

@Controller()
export class HealthController {
  private readonly leased = takesLease(appRole());

  constructor(private readonly storage: StorageHealth) {}

  /**
   * Liveness probe (R-NFR-07), 200 while the process serves: the load balancer and Docker read it.
   * While a copy drains, the balancer's own check gets 503 before this runs (config/role/drain).
   * `storage` reports the store new files go to (docs/45): «down» is for the owner to see, never a
   * reason to take a copy out of the balancer. `lease`, on a worker only: roll.sh waits for `held`
   * on a new worker before the roll goes on (docs/09 «Worker handover»).
   */
  @Route(routes.health)
  async check(): Promise<RouteResult<typeof routes.health>> {
    const storage = await this.storage.view();
    return { status: 'ok', storage, lease: this.leased ? leaseState() : undefined };
  }
}
