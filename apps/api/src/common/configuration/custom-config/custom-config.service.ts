import type { Json } from '@ab/db';
import type { CustomConfigUpsert, CustomConfigView } from '@ab/settings';
import { Injectable, Optional } from '@nestjs/common';
import { CACHE_KEYS } from '@/common/infra/cache/cache-keys';
import { SharedCache } from '@/common/infra/cache/shared-cache';
import { toCustomView } from './custom-config.mapper';
import { CustomConfigRepo } from './custom-config.repo';

/** The public rows' shared copy (Redis only): GET /settings/public is read by every page load. */
const PUBLIC_ROWS_TTL_MS = 60_000;

interface PublicRow {
  key: string;
  value: Json;
  is_public: boolean;
}

/**
 * `custom_config` (migration 20261005000250): free-form admin entries, written by the service role.
 */
@Injectable()
export class CustomConfigService {
  constructor(
    private readonly repo: CustomConfigRepo,
    @Optional() private readonly shared?: SharedCache,
  ) {}

  async list(): Promise<CustomConfigView[]> {
    const { data, error } = await this.repo.list();
    if (error) throw new Error(`custom_config read failed: ${error.message}`);
    return data.map(toCustomView);
  }

  async find(key: string): Promise<CustomConfigView | null> {
    const { data, error } = await this.repo.find(key);
    if (error) throw new Error(`custom_config read failed: ${error.message}`);
    return data ? toCustomView(data) : null;
  }

  /**
   * Public rows only, as the GET /settings/public whitelist's input (shared for a minute with
   * Redis).
   */
  publicRows(): Promise<PublicRow[]> {
    const load = (): Promise<PublicRow[]> => this.readPublic();
    return this.shared
      ? this.shared.read({ key: CACHE_KEYS.customPublic, ttlMs: PUBLIC_ROWS_TTL_MS, load })
      : load();
  }

  private async readPublic(): Promise<PublicRow[]> {
    const { data, error } = await this.repo.publicRows();
    if (error) throw new Error(`custom_config read failed: ${error.message}`);
    return data;
  }

  async upsert(key: string, input: CustomConfigUpsert, actorId: string): Promise<CustomConfigView> {
    const row = {
      key,
      value: input.value as NonNullable<Json>,
      description: input.description ?? null,
      is_public: input.isPublic,
      updated_by: actorId,
    };
    const { data, error } = await this.repo.upsert(row);
    await this.forgetPublic();
    if (error) throw new Error(`custom_config write failed: ${error.message}`);
    return toCustomView(data);
  }

  /** false when there was no such entry. */
  async remove(key: string): Promise<boolean> {
    const { data, error } = await this.repo.remove(key);
    await this.forgetPublic();
    if (error) throw new Error(`custom_config delete failed: ${error.message}`);
    return data.length > 0;
  }

  private async forgetPublic(): Promise<void> {
    await this.shared?.invalidate({ topic: 'custom-config', keys: [CACHE_KEYS.customPublic] });
  }
}
