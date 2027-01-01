import {
  type BeforeApplicationShutdown,
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { SHUTDOWN_BOUND_MS, type StopOutcome } from '@/common/jobs/shutdown';
import { WorkTakers } from '@/common/jobs/work/takers';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import { workLane } from '@/common/jobs/work/work.schemas';
import { WORK_DELIVERY } from '@/common/jobs/work/work.tokens';
import { loadEnv } from '@/config/env/env';
import { BackgroundJob } from '@/config/role/background-job';
import type { KickOptions } from '@/config/role/kick-options';

/** Runs the takers where APP_ROLE runs jobs. */
@BackgroundJob({ name: 'work', kick: 'kick' })
@Injectable()
export class WorkJob implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly log = new Logger(WorkJob.name);

  constructor(
    @Inject(WORK_DELIVERY) private readonly delivery: WorkDelivery,
    @Inject(WorkTakers) private readonly takers: WorkTakers,
  ) {}

  onApplicationBootstrap(): void {
    const off = loadEnv().WORK_OFF;
    const waits = off.filter((kind) => this.takers.knows(kind));
    const unknown = off.filter((kind) => !this.takers.knows(kind));
    if (waits.length > 0) this.log.warn(`WORK_OFF: ${waits.join(', ')} waits in work_items`);
    if (unknown.length > 0) {
      this.log.warn(`WORK_OFF: no kind of work is called ${unknown.join(', ')}`);
    }
    this.delivery.start(this.takers.open(off));
  }

  beforeApplicationShutdown(): Promise<StopOutcome> {
    return this.delivery.stop(SHUTDOWN_BOUND_MS);
  }

  /** Look now at `lane`, or at every lane. */
  async kick(options: KickOptions = {}): Promise<void> {
    const { data } = workLane.safeParse(options.lane);
    const lanes = data === undefined ? workLane.options : [data];
    await Promise.all(lanes.map((lane) => this.delivery.look(lane)));
  }
}
