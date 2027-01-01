import { isWaLine } from '@ab/catalog';
import type { CommsSource } from '@ab/settings';
import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { integrationRefreshMs } from '@/common/configuration/integrations/integration-refresh';
import {
  callsNumber,
  setCallsNumber,
  type CallsNumber,
} from '@/common/configuration/integrations/calls-number';
import { setNumbersOverlay, type NumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { loadEnv } from '@/config/env/env';
import { callsNumberOf, overlayNumber } from './numbers.env';
import { moduleOverlay, type DefaultNumber } from '@/modules/messaging/numbers/lines/numbers.lines';
import { NumbersRepo } from '@/modules/messaging/numbers/numbers.repo';
import type { NumberSecretName } from '@ab/shared';
import { NumbersSecrets } from './numbers.secrets';
import { NumbersSettings } from '@/modules/messaging/numbers/numbers.settings';
import { MetaAppsLinks, withMetaApp } from '@/modules/messaging/numbers/meta-apps/store';
import type { LinkedApps } from '@/modules/messaging/numbers/meta-apps/store';

const MIN_REFRESH_MS = 1_000;

/**
 * NumbersConfig (docs/23 §2c): the port WhatsappModule's config comes through. comms_source =
 * legacy (the default, and whenever the setting is unknown) clears the numbers overlay, so
 * loadEnv() and every send are exactly today's. module: each role's default enabled number supplies
 * that role's line keys instead of the legacy WA_* ones, and every number rides along with its own
 * credentials (phase 5 routing, docs/23c). Refreshed at boot (before WhatsappModule starts), on the
 * integration refresh period and after every numbers write (never when the database config is off).
 * Never logs a value.
 */
@Injectable()
export class NumbersConfig implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(NumbersConfig.name);
  private timer: NodeJS.Timeout | null = null;
  private fromDb = false;
  private loaded = false;
  private generation = 0;

  constructor(
    private readonly settings: NumbersSettings,
    private readonly queries: NumbersRepo,
    private readonly secrets: NumbersSecrets,
    private readonly links: MetaAppsLinks,
  ) {}

  async onModuleInit(): Promise<void> {
    // INTEGRATION_CONFIG_FROM_DB=false (unit tests, env-only runs): never read; legacy.
    const everyMs = integrationRefreshMs(loadEnv());
    if (everyMs === null) return;
    this.fromDb = true;
    await this.refresh();
    this.timer = setInterval(() => void this.refresh(), Math.max(everyMs, MIN_REFRESH_MS)).unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async source(): Promise<CommsSource> {
    return (await this.settings.read()).comms_source === 'module' ? 'module' : 'legacy';
  }

  /** After a numbers or source write: refresh(), unless the database config is off (docs/25 §7). */
  reload(): Promise<boolean> {
    return this.fromDb ? this.refresh() : Promise.resolve(true);
  }

  /**
   * Never throws. true = the overlay matches the stored source now. Only the latest call installs
   * its result (a slow interval load never overwrites a newer write's). A failed load keeps the
   * current state, except that module mode with nothing loaded yet (boot) fails closed: every line
   * blank.
   */
  async refresh(): Promise<boolean> {
    const generation = ++this.generation;
    let source: CommsSource | null = null;
    try {
      source = await this.source();
      const next = source === 'module' ? await this.build() : null;
      const calls = await this.callsNumber();
      if (generation === this.generation) this.install(next, calls);
      return true;
    } catch (e) {
      if (source === 'module' && !this.loaded && generation === this.generation) setNumbersOverlay(this.overlayOf([]));
      this.log.warn(`numbers config not loaded, keeping the current one: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }

  private install(next: NumbersOverlay | null, calls: CallsNumber | null): void {
    setNumbersOverlay(next);
    setCallsNumber(calls);
    this.loaded = true;
  }

  /**
   * The enabled default `calls` number (docs/28 §10), under either source; null = none (calls use
   * the chat line). A failed read keeps the current one and never fails the numbers refresh (e.g.
   * before migration 983).
   */
  async callsNumber(): Promise<CallsNumber | null> {
    try {
      const row = await this.queries.callsDefault();
      return row ? callsNumberOf(row, loadEnv()) : null;
    } catch (e) {
      this.log.warn(
        `calls number not loaded, keeping the current one: ${e instanceof Error ? e.message : String(e)}`,
      );
      return callsNumber();
    }
  }

  /** The module side now (parity reads it too); each number's own secrets (docs/23c), one read. */
  async build(): Promise<NumbersOverlay> {
    const apps = await this.links.load();
    const rows = await this.queries.all();
    const secrets = await this.secrets.readMany(rows.map((r) => r.id));
    const env = loadEnv();
    const numbers = rows.map((row) =>
      overlayNumber(withMetaApp({ row, secrets: secrets.get(row.id) ?? {} }, apps), env),
    );
    return { ...this.overlayOf(await this.defaults(apps, secrets)), numbers };
  }

  overlayOf(defaults: readonly DefaultNumber[]): NumbersOverlay {
    return moduleOverlay(defaults, (key) => this.log.warn(`number value for ${key} is invalid and ignored`));
  }

  /**
   * Each messaging role's default with its app (a `calls` number supplies no WA_* key). `read`:
   * secrets already read for these numbers; a default missing from it is read now.
   */
  async defaults(
    apps?: LinkedApps,
    read: ReadonlyMap<string, Partial<Record<NumberSecretName, string>>> = new Map(),
  ): Promise<(DefaultNumber & { label: string })[]> {
    const linked = apps ?? (await this.links.load());
    const rows = (await this.queries.defaults()).flatMap((r) => (isWaLine(r.purpose) ? [{ ...r, purpose: r.purpose }] : []));
    const missing = rows.filter((r) => !read.has(r.id)).map((r) => r.id);
    const secrets = new Map([...read, ...(await this.secrets.readMany(missing))]);
    return rows.map((r) => {
      const own = withMetaApp({ row: r, secrets: secrets.get(r.id) ?? {} }, linked);
      const version = own.version ? { version: own.version } : {};
      return { ...r, app_id: own.row.app_id, secrets: own.secrets, ...version };
    });
  }
}
