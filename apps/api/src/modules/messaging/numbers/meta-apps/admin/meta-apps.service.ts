import type { MetaAppCreate, MetaAppSecretName, MetaAppUpdate, MetaAppView } from '@ab/shared';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  MetaAppSecretsRepo,
  MetaAppsRepo,
  type MetaAppRow,
} from '@/modules/messaging/numbers/meta-apps/store';
import { NumbersEffects } from '@/modules/messaging/numbers/numbers.effects';
import { metaAppView } from './meta-apps.mapper';

/** What the audit keeps of an app: no secret (secrets are not on the row anyway). */
function audited(row: MetaAppRow) {
  const { id, label, business_id, app_id, api_version, enabled } = row;
  return { id, label, business_id, app_id, api_version, enabled };
}

const missing = (): never => {
  throw new NotFoundException({ message: 'meta_app_not_found' });
};

interface Secret {
  id: string;
  name: MetaAppSecretName;
}

/**
 * Reusable Meta app settings (docs/71 part 1): service-role writes only, each audited, each
 * followed by a line config reload (NumbersEffects) so linked numbers apply it without a restart.
 */
@Injectable()
export class MetaAppsService {
  constructor(
    @Inject(MetaAppsRepo) private readonly apps: MetaAppsRepo,
    @Inject(MetaAppSecretsRepo) private readonly secrets: MetaAppSecretsRepo,
    @Inject(NumbersEffects) private readonly effects: NumbersEffects,
  ) {}

  async list(): Promise<MetaAppView[]> {
    const [rows, status, numbers] = await Promise.all([
      this.apps.all(),
      this.secrets.status(),
      this.apps.numbers(),
    ]);
    const linked = (id: string) => numbers.filter((n) => n.meta_app_id === id).length;
    return rows.map((row) => metaAppView(row, { status, linked: linked(row.id) }));
  }

  private async view(id: string): Promise<MetaAppView> {
    const [row, status, numbers] = await Promise.all([
      this.apps.byId(id),
      this.secrets.status(),
      this.apps.linked(id),
    ]);
    return metaAppView(row ?? missing(), { status, linked: numbers.length });
  }

  async create(body: MetaAppCreate, actorId: string): Promise<MetaAppView> {
    const row = await this.apps.insert({ row: body, actorId });
    const after = audited(row);
    await this.effects.after({ ...this.entry(row.id, actorId), action: 'create', after });
    return this.view(row.id);
  }

  async update(id: string, body: MetaAppUpdate, actorId: string): Promise<MetaAppView> {
    const before = await this.existing(id);
    const row = (await this.apps.update(id, { patch: body, actorId })) ?? missing();
    const change = { action: 'update', before: audited(before), after: audited(row) };
    await this.effects.after({ ...this.entry(id, actorId), ...change });
    return this.view(id);
  }

  /** Its Vault entries go with it; 409 meta_app_in_use while a number is linked (the repo). */
  async remove(id: string, actorId: string): Promise<void> {
    const before = await this.existing(id);
    if (!(await this.apps.remove(id))) missing();
    const change = { action: 'delete', before: audited(before) };
    await this.effects.after({ ...this.entry(id, actorId), ...change });
  }

  async setSecret(target: Secret & { value: string }, actorId: string): Promise<MetaAppView> {
    await this.existing(target.id);
    await this.secrets.set({ id: target.id, name: target.name }, target.value);
    const change = { action: 'secret_set', after: { name: target.name } };
    await this.effects.after({ ...this.entry(target.id, actorId), ...change });
    return this.view(target.id);
  }

  async clearSecret(target: Secret, actorId: string): Promise<MetaAppView> {
    await this.existing(target.id);
    const cleared = await this.secrets.clear(target);
    const change = { action: 'secret_clear', after: { name: target.name, cleared } };
    await this.effects.after({ ...this.entry(target.id, actorId), ...change });
    return this.view(target.id);
  }

  private async existing(id: string): Promise<MetaAppRow> {
    return (await this.apps.byId(id)) ?? missing();
  }

  private entry(entityId: string, actorId: string) {
    return { actorId, entity: 'wa_meta_apps', entityId };
  }
}
