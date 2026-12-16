import type { MetaTokenInfo } from '@ab/shared';
import { vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import type { MetaGraph } from '@/modules/messaging/numbers/meta-apps/check';
import { TokenExpiry } from '@/modules/messaging/numbers/meta-apps/expiry/token-expiry';
import type { MetaAppSecretsRepo, MetaAppsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';

// Test-only (excluded from the build): the expiry job over fake rows, a fake Graph keyed by token
// and a push that keeps one bell row per subject, like the real dedup key.

export const NUMBER = 'n0000000-0000-4000-8000-000000000001';

export function expiry(expiresAt: Readonly<Record<string, string | null>>) {
  const repo = {
    all: vi.fn(async () => [metaAppRow()]),
    numbers: vi.fn(async () => [
      { id: NUMBER, label: 'Sales', enabled: true, phone_number_id: '1', meta_app_id: null },
    ]),
  };
  const secrets = {
    read: vi.fn(async () => new Map([[metaAppRow().id, { access_token: 'app-token-fake' }]])),
    numberTokens: vi.fn(async () => new Map([[NUMBER, 'own-token-fake']])),
  };
  const info = (token: string): MetaTokenInfo | null =>
    token in expiresAt
      ? { valid: true, type: 'SYSTEM_USER', expires_at: expiresAt[token] ?? null, scopes: [] }
      : null;
  const token = vi.fn(async (t: { token: string }) => info(t.token));
  const bell = new Set<string>();
  const notifyAdmins = vi.fn(async (_kind: string, e: { subject: string }) => {
    bell.add(e.subject);
  });
  const job = new TokenExpiry(
    repo as unknown as MetaAppsRepo,
    secrets as unknown as MetaAppSecretsRepo,
    { token } as unknown as MetaGraph,
    { notifyAdmins } as unknown as PushService,
  );
  return { job, repo, secrets, token, notifyAdmins, bell };
}
