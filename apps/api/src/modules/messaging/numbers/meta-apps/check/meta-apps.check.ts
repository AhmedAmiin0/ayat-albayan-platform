import { metaAppCheckSchema, type MetaAppCheck, type MetaAppNumberStatus } from '@ab/shared';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asResponse } from '@/common/http/returns';
import { loadEnv } from '@/config/env/env';
import {
  MetaAppSecretsRepo,
  MetaAppsRepo,
  type NumberLink,
} from '@/modules/messaging/numbers/meta-apps/store';
import type { GraphTarget } from './check.types';
import { MetaGraph } from './meta-graph';

interface At {
  base: string | undefined;
  version: string;
}

/** null = no base or no token: nothing to ask Graph. */
const targetOf = (at: At, token: string | undefined): GraphTarget | null =>
  at.base && token ? { base: at.base, version: at.version, token } : null;

/**
 * The check of a Meta app (docs/71 part 1): Graph debug_token of the app's own token, and each
 * linked number's status read with its effective token (its own, else the app's). Graph failing
 * is a null token or a number not ok, never a 500. The answer carries no token.
 */
@Injectable()
export class MetaAppsCheck {
  constructor(
    @Inject(MetaAppsRepo) private readonly apps: MetaAppsRepo,
    @Inject(MetaAppSecretsRepo) private readonly secrets: MetaAppSecretsRepo,
    @Inject(MetaGraph) private readonly graph: MetaGraph,
  ) {}

  async check(id: string, now: Date): Promise<MetaAppCheck> {
    const app = await this.apps.byId(id);
    if (!app) throw new NotFoundException({ message: 'meta_app_not_found' });
    const numbers = await this.apps.linked(id);
    const [appSecrets, own] = await Promise.all([
      this.secrets.read([id]),
      this.secrets.numberTokens(numbers.map((n) => n.id)),
    ]);
    const at = { base: loadEnv().WA_API_BASE, version: app.api_version };
    const appToken = appSecrets.get(id)?.access_token;
    const target = targetOf(at, appToken);
    const [token, statuses] = await Promise.all([
      target ? this.graph.token(target) : null,
      Promise.all(numbers.map((n) => this.numberOf(n, targetOf(at, own.get(n.id) ?? appToken)))),
    ]);
    const server_now = now.toISOString();
    return asResponse(metaAppCheckSchema, { server_now, token, numbers: statuses });
  }

  private async numberOf(n: NumberLink, target: GraphTarget | null): Promise<MetaAppNumberStatus> {
    const phone = target
      ? await this.graph.phone({ ...target, phoneNumberId: n.phone_number_id })
      : null;
    return {
      id: n.id,
      label: n.label,
      enabled: n.enabled,
      ok: phone !== null,
      status: phone?.status ?? null,
      quality_rating: phone?.quality_rating ?? null,
    };
  }
}
