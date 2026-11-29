import {
  GOOGLE_SETTING_KEYS,
  GOOGLE_SYNC_MODES,
  GOOGLE_WINDOW_DAYS,
  type GoogleSettingsInput,
  type GoogleSyncSettings,
} from '@ab/catalog';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { CACHE_KEYS } from '@/common/infra/cache/cache-keys';
import { SharedCache } from '@/common/infra/cache/shared-cache';
import { TtlCache } from '@/common/infra/cache/ttl-cache';
import {
  DEFAULT_TTL_MS,
  SETTINGS_CACHE_MS,
} from '@/common/configuration/config-store/config-store.types';
import { DB, type Db } from '@/common/db/db.module';
import { kickConfigReload } from '@/config/role/worker-kick';

export const GOOGLE_DEFAULTS: GoogleSyncSettings = {
  enabled: false,
  mode: 'dry_run',
  window_days: GOOGLE_WINDOW_DAYS.default,
};

/** Missing or malformed rows read as the safe defaults: OFF and dry_run (docs/24 §4). */
export function readGoogleSettings(
  rows: readonly { key: string; value: unknown }[],
): GoogleSyncSettings {
  const v = new Map(rows.map((r) => [r.key, r.value]));
  const mode = v.get(GOOGLE_SETTING_KEYS.mode);
  const days = v.get(GOOGLE_SETTING_KEYS.window_days);
  return {
    enabled: v.get(GOOGLE_SETTING_KEYS.enabled) === true,
    mode: GOOGLE_SYNC_MODES.find((m) => m === mode) ?? 'dry_run',
    window_days:
      typeof days === 'number' &&
      Number.isInteger(days) &&
      days >= GOOGLE_WINDOW_DAYS.min &&
      days <= GOOGLE_WINDOW_DAYS.max
        ? days
        : GOOGLE_WINDOW_DAYS.default,
  };
}

/** Cached for SETTINGS_CACHE_MS; write() drops the cache everywhere so OFF applies at once. */

type SettingValue = GoogleSettingsInput[keyof GoogleSettingsInput];
@Injectable()
export class GoogleSettings {
  private readonly cache: TtlCache<GoogleSyncSettings>;

  constructor(
    @Inject(DB) private readonly db: Db,
    @Optional() @Inject(SETTINGS_CACHE_MS) ttlMs: number = DEFAULT_TTL_MS,
    @Optional() private readonly shared?: SharedCache,
  ) {
    this.cache = new TtlCache(ttlMs, () => this.load());
    shared?.on('settings', () => this.cache.clear());
  }

  read(): Promise<GoogleSyncSettings> {
    return this.cache.get();
  }

  /** Uncached: the processor's check before each Google write (only when items were claimed). */
  fresh(): Promise<GoogleSyncSettings> {
    return this.load();
  }

  async write(input: { values: GoogleSettingsInput; actorId: string }): Promise<void> {
    try {
      for (const [field, key] of Object.entries(GOOGLE_SETTING_KEYS) as [
        keyof GoogleSettingsInput,
        string,
      ][])
        await this.writeOne({ key, value: input.values[field], actorId: input.actorId });
    } finally {
      this.cache.clear();
      kickConfigReload();
      await this.shared?.invalidate({ topic: 'settings', keys: [CACHE_KEYS.settingsRows] });
    }
  }

  private async writeOne(row: {
    key: string;
    value: SettingValue;
    actorId: string;
  }): Promise<void> {
    if (row.value === undefined) return;
    const { key, value, actorId } = row;
    const { error } = await this.db.from('settings').upsert({ key, value, updated_by: actorId });
    if (error) throw new Error(`google settings write failed: ${error.message}`);
  }

  /** The next read() asks the database (the worker's config-reload kick). */
  forget(): void {
    this.cache.clear();
  }

  private async load(): Promise<GoogleSyncSettings> {
    const { data, error } = await this.db
      .from('settings')
      .select('key, value')
      .in('key', Object.values(GOOGLE_SETTING_KEYS));
    if (error) throw new Error(`google settings read failed: ${error.message}`);
    return readGoogleSettings(data);
  }
}
