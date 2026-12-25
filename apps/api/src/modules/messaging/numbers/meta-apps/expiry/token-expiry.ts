import { Inject, Injectable } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { envFrom } from '@/config/env/env';
import { MetaGraph } from '@/modules/messaging/numbers/meta-apps/check';
import { MetaAppSecretsRepo, MetaAppsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { expiryNotice } from './expiry-notice';
import { expiryThreshold } from './expiry-threshold';
import type { TokenTarget } from './expiry.types';
import { tokenTargets } from './token-targets';

/**
 * The Meta token expiry warning (docs/71 part 1): every stored token (apps, numbers' own, the
 * integration WA_ACCESS_TOKEN outside the numbers overlay) is asked once per run, all at once; one
 * failing never stops the others. Four reads whatever the number of tokens. Never logs a token.
 */
@Injectable()
export class TokenExpiry {
  constructor(
    @Inject(MetaAppsRepo) private readonly apps: MetaAppsRepo,
    @Inject(MetaAppSecretsRepo) private readonly secrets: MetaAppSecretsRepo,
    @Inject(MetaGraph) private readonly graph: MetaGraph,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  /**
   * The number of notices raised (a repeat is a no-op at the push dedup key). Rejects, after the
   * last token, when a notice could not be written: the job's heartbeat must not show a success.
   */
  async run(now: Date): Promise<number> {
    const env = envFrom(null);
    const base = env.WA_API_BASE;
    if (!base) return 0;
    const [apps, numbers, numberTokens] = await Promise.all([
      this.apps.all(),
      this.apps.numbers(),
      this.secrets.numberTokens(null),
    ]);
    const appSecrets = await this.secrets.read(apps.map((a) => a.id));
    const integration = { token: env.WA_ACCESS_TOKEN, version: env.WA_API_VERSION };
    const targets = tokenTargets({ apps, appSecrets, numbers, numberTokens, integration });
    const runs = await Promise.allSettled(targets.map((t) => this.one(t, { base, now })));
    const lost = runs.find((r) => r.status === 'rejected');
    if (lost) throw lost.reason;
    return runs.filter((r) => r.status === 'fulfilled' && r.value).length;
  }

  private async one(t: TokenTarget, at: { base: string; now: Date }): Promise<boolean> {
    const info = await this.graph.token({ base: at.base, version: t.version, token: t.token });
    const expiresAt = info?.expires_at ?? null;
    const days = expiryThreshold(expiresAt, at.now);
    if (days === null || expiresAt === null) return false;
    await this.push.notifyAdmins('google_sync_alert', expiryNotice(t, { days, expiresAt }));
    return true;
  }
}
