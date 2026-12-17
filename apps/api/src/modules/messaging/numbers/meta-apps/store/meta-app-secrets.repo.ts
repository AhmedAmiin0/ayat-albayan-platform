import { metaAppSecretNameSchema, type MetaAppSecretName } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, type PgErrorMap } from '@/common/db/errors';
import type { MetaAppSecrets, MetaAppSecretStatus } from './store.types';

/** One secret of one app: the RPCs' address. */
interface Slot {
  id: string;
  name: MetaAppSecretName;
}

interface Named {
  meta_app_id: string;
  name: string;
}

/** The database's text may quote the value: an error names the step and its code only. */
const quiet = (step: string): PgErrorMap => ({
  otherwise: (e) => new Error(`meta app secret ${step} failed: ${e.code}`),
});

function grouped<R extends Named>(
  rows: readonly R[],
  pick: (r: R) => string,
): Map<string, MetaAppSecrets> {
  const out = new Map<string, MetaAppSecrets>();
  for (const r of rows) {
    const name = metaAppSecretNameSchema.safeParse(r.name);
    if (name.success) out.set(r.meta_app_id, { ...out.get(r.meta_app_id), [name.data]: pick(r) });
  }
  return out;
}

/**
 * A Meta app's Vault secrets (migration 20261217000100): wa_meta_app:<id>:<name>. No method logs
 * a value; only read() and numberTokens() return one, for the line config, the check and the
 * expiry job.
 */
@Injectable()
export class MetaAppSecretsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async set(target: Slot, value: string): Promise<void> {
    const args = { p_id: target.id, p_name: target.name, p_value: value };
    maybe(await this.db.rpc('wa_meta_app_secret_set', args), quiet('set'));
  }

  async clear(target: Slot): Promise<boolean> {
    const args = { p_id: target.id, p_name: target.name };
    return maybe(await this.db.rpc('wa_meta_app_secret_clear', args), quiet('clear'));
  }

  /** App id → secret name → when it was set. */
  async status(): Promise<MetaAppSecretStatus> {
    const rows = maybe(await this.db.rpc('wa_meta_app_secret_status'), quiet('status'));
    return grouped(rows, (r) => r.updated_at);
  }

  /** The decrypted values of these apps, in one call. Never log the result. */
  async read(ids: readonly string[]): Promise<ReadonlyMap<string, MetaAppSecrets>> {
    const res = await this.db.rpc('wa_meta_app_secret_read', { p_ids: [...ids] });
    return grouped(maybe(res, quiet('read')), (r) => r.value);
  }

  /** Each number's OWN access token (null = every number), in one call. Never log the result. */
  async numberTokens(ids: readonly string[] | null): Promise<ReadonlyMap<string, string>> {
    const res = await this.db.rpc('wa_number_access_tokens', { p_ids: ids ? [...ids] : null });
    return new Map(maybe(res, quiet('tokens')).map((r) => [r.number_id, r.value]));
  }
}
