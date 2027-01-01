import { vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { NumbersConfig } from './numbers.config';
import { numberRow } from '@/modules/messaging/numbers/numbers.fakes';
import type { NumberRow, NumbersRepo } from '@/modules/messaging/numbers/numbers.repo';
import type { NumbersSecrets } from './numbers.secrets';
import { NumbersSettings } from '@/modules/messaging/numbers/numbers.settings';
import type { LinkedApps, MetaAppsLinks } from '@/modules/messaging/numbers/meta-apps/store';

// Test-only (excluded from the build): a NumbersConfig over a stored source and fake rows (`defaults` =
// each role's default enabled number, `all` = every wa_numbers row; no calls number unless a test
// sets one; no linked Meta app unless `seams.load` gives some).

type Rows = () => Promise<NumberRow[]>;

interface Seams {
  defaults?: Rows;
  all?: Rows;
  load?: () => Promise<LinkedApps>;
  read?: () => Promise<Record<string, string>>;
  readMany?: (ids: readonly string[]) => Promise<Map<string, Record<string, string>>>;
}

export function config(
  source: 'legacy' | 'module',
  defaults = vi.fn(async () => [numberRow()]),
  all = vi.fn(async () => [numberRow()]),
) {
  return configWith(source, { defaults, all });
}

export function configWith(source: 'legacy' | 'module', seams: Seams) {
  const queries = {
    defaults: seams.defaults ?? vi.fn(async () => [numberRow()]),
    all: seams.all ?? vi.fn(async () => [numberRow()]),
    callsDefault: vi.fn(async () => null),
  } as unknown as NumbersRepo;
  const read = seams.read ?? vi.fn(async () => ({ access_token: 'token-fake' }));
  const readMany =
    seams.readMany ??
    vi.fn(async (ids: readonly string[]) => {
      const values = await Promise.all(ids.map(async (id) => [id, await read()] as const));
      return new Map(values);
    });
  const secrets = { read, readMany } as unknown as NumbersSecrets;
  const links = { load: seams.load ?? vi.fn(async () => new Map()) } as unknown as MetaAppsLinks;
  const settings = readerOf(NumbersSettings, { comms_source: source });
  return new NumbersConfig(settings, queries, secrets, links);
}
