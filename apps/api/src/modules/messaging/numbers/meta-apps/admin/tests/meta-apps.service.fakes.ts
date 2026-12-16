import { vi } from 'vitest';
import { MetaAppsService } from '@/modules/messaging/numbers/meta-apps/admin/meta-apps.service';
import type { MetaAppSecretsRepo, MetaAppsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';
import type { NumbersEffects } from '@/modules/messaging/numbers/numbers.effects';

// Test-only (excluded from the build): a MetaAppsService over fake repos and effects.

export const ACTOR = 'a0000000-0000-4000-8000-000000000001';
export const SECRET = 'app-token-fake';

export function service(row: ReturnType<typeof metaAppRow> | null = metaAppRow()) {
  const link = { id: 'n1', label: 'L', enabled: true, phone_number_id: '1', meta_app_id: row?.id };
  const repo = {
    all: vi.fn(async () => (row ? [row] : [])),
    byId: vi.fn(async () => row),
    insert: vi.fn(async () => row),
    update: vi.fn(async () => row),
    remove: vi.fn(async () => row !== null),
    numbers: vi.fn(async () => [link, { ...link, id: 'n2', meta_app_id: null }]),
    linked: vi.fn(async () => [link]),
  };
  const secrets = {
    status: vi.fn(async () => new Map([[metaAppRow().id, { app_secret: 't' }]])),
    set: vi.fn(async () => undefined),
    clear: vi.fn(async () => true),
  };
  const effects = { after: vi.fn(async () => undefined) };
  const svc = new MetaAppsService(
    repo as unknown as MetaAppsRepo,
    secrets as unknown as MetaAppSecretsRepo,
    effects as unknown as NumbersEffects,
  );
  return { svc, repo, secrets, effects };
}
