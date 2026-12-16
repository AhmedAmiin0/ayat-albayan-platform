import { Inject, Injectable } from '@nestjs/common';
import { MetaAppSecretsRepo } from './meta-app-secrets.repo';
import { MetaAppsRepo } from './meta-apps.repo';
import type { LinkedApps } from './store.types';

/**
 * The apps a linked number reads its shared settings from (NumbersConfig): every ENABLED app with
 * its secrets, in two reads whatever the number of apps or numbers. A disabled app is as if not
 * linked: its numbers fall back to their own settings. Holds secrets: never log the result.
 */
@Injectable()
export class MetaAppsLinks {
  constructor(
    @Inject(MetaAppsRepo) private readonly apps: MetaAppsRepo,
    @Inject(MetaAppSecretsRepo) private readonly secrets: MetaAppSecretsRepo,
  ) {}

  async load(): Promise<LinkedApps> {
    const enabled = (await this.apps.all()).filter((a) => a.enabled);
    if (enabled.length === 0) return new Map();
    const values = await this.secrets.read(enabled.map((a) => a.id));
    return new Map(
      enabled.map((a) => [
        a.id,
        { app_id: a.app_id, api_version: a.api_version, secrets: values.get(a.id) ?? {} },
      ]),
    );
  }
}
