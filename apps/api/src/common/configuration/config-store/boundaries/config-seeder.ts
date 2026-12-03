import type { Json } from '@ab/db';
import { bundleText, REGISTRY_VERSION, seedPayload } from '@ab/settings';
import arBundle from '@ab/shared/i18n/ar.json';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { z } from 'zod';
import { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { ConfigStoreRepo } from '@/common/configuration/config-store/store/config-store.repo';
import { BackgroundJob } from '@/config/role/background-job';

/** Just after boot, not during it: booting touches no network (jobs.wiring test). */
export const SEED_DELAY_MS = 1_000;

/** What config_seed answered: applied/failed, or skipped ('locked' | 'older_build'). */
const seedOutcome = z.object({
  applied: z.number().optional(),
  failed: z.array(z.string()).optional(),
  skipped: z.string().optional(),
  stored: z.number().optional(),
});

type SeedOutcome = z.infer<typeof seedOutcome>;

type SeedLog = Pick<Logger, 'log' | 'warn' | 'error'>;

const asOutcome = (data: unknown): SeedOutcome => seedOutcome.safeParse(data).data ?? {};

/**
 * One log line per run: skipped (and why), or applied with the failed keys (a warning when any).
 */
function report(out: SeedOutcome, log: SeedLog): void {
  if (out.skipped !== undefined) {
    const stored = out.stored === undefined ? '' : ` (stored registry ${out.stored})`;
    log.log(`config seed skipped: ${out.skipped}${stored}`);
    return;
  }
  reportApplied(out, log);
}

function reportApplied(out: SeedOutcome, log: SeedLog): void {
  const failed = out.failed ?? [];
  const applied = out.applied ?? 0;
  if (failed.length > 0) log.warn(`config seed applied ${applied}, failed: ${failed.join(', ')}`);
  else log.log(`config seed applied ${applied}, failed none`);
}

/**
 * One config_seed call (docs/26 §2b): SEED_ENTRIES' metadata, with the BUNDLED Arabic hint
 * (ar.json, never the overrides) as description_seed, and REGISTRY_VERSION. It carries no value:
 * the RPC never writes one. Never throws: a failure is logged and answered null, so it can never
 * block boot.
 */
export async function runConfigSeed(
  repo: Pick<ConfigStoreRepo, 'seed'>,
  log: SeedLog = new Logger('ConfigSeeder'),
): Promise<SeedOutcome | null> {
  try {
    const entries = seedPayload(bundleText(arBundle)) as unknown as Json;
    const { data, error } = await repo.seed(entries, REGISTRY_VERSION);
    if (error) throw new Error(error.message);
    const out = asOutcome(data);
    report(out, log);
    return out;
  } catch (e) {
    log.error(`config seed failed: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}

/** Seeds the settings metadata once per boot (shortly after it), then drops the store's cache. */
@BackgroundJob({ name: 'config-seed' })
@Injectable()
export class ConfigSeeder implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly log = new Logger(ConfigSeeder.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly repo: ConfigStoreRepo,
    private readonly store: ConfigStore,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setTimeout(() => void this.run(), SEED_DELAY_MS).unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  async run(): Promise<SeedOutcome | null> {
    const out = await runConfigSeed(this.repo, this.log);
    if (out?.applied) this.store.invalidate();
    return out;
  }
}
