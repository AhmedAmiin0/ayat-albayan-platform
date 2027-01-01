import {
  type BeforeApplicationShutdown,
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { stopWithin, Ticker } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';
import { TokenExpiry } from './token-expiry';

const MINUTE = 60_000;

/**
 * The daily Meta token expiry check (docs/71 part 1). Not at boot (every API test boots
 * AppModule). Idempotent: the notice's subject is its dedup key.
 */
@BackgroundJob({ name: 'meta-token-expiry' })
@Injectable()
export class TokenExpiryJob implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly log = new Logger(TokenExpiryJob.name);
  private readonly ticker = new Ticker({
    name: TokenExpiryJob.name,
    firstMs: 27 * MINUTE,
    everyMs: 1_440 * MINUTE,
    run: () => this.runOnce(),
  });

  constructor(@Inject(TokenExpiry) private readonly expiry: TokenExpiry) {}

  onApplicationBootstrap(): void {
    this.ticker.start();
  }

  async beforeApplicationShutdown(): Promise<void> {
    await stopWithin(this.ticker);
  }

  /** Never throws; the number of notices raised. */
  async runOnce(now = new Date()): Promise<number> {
    try {
      return await this.expiry.run(now);
    } catch (e) {
      this.log.error(`meta token expiry failed: ${e instanceof Error ? e.message : String(e)}`);
      return 0;
    }
  }
}
