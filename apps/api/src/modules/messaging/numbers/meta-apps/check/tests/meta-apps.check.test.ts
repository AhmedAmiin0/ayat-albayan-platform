import { NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MetaAppsCheck, type MetaGraph } from '@/modules/messaging/numbers/meta-apps/check';
import type { MetaAppSecretsRepo, MetaAppsRepo } from '@/modules/messaging/numbers/meta-apps/store';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';

const NOW = new Date('2026-12-16T12:00:00Z');
const OWN = '00000000-0000-4000-8000-0000000000a1';
const SHARED = '00000000-0000-4000-8000-0000000000a2';
const link = (id: string, label: string) => ({
  id,
  label,
  enabled: true,
  phone_number_id: `p-${label}`,
  meta_app_id: metaAppRow().id,
});
const INFO = { valid: true, type: 'SYSTEM_USER', expires_at: null, scopes: ['x'] };

function setup(over: { appToken?: string; row?: unknown } = {}) {
  const appSecrets = over.appToken === undefined ? { access_token: 'app-token-fake' } : {};
  const repo = {
    byId: vi.fn(async () => ('row' in over ? over.row : metaAppRow())),
    linked: vi.fn(async () => [link(OWN, 'own'), link(SHARED, 'shared')]),
  } as unknown as MetaAppsRepo;
  const secrets = {
    read: vi.fn(async () => new Map([[metaAppRow().id, appSecrets]])),
    numberTokens: vi.fn(async () => new Map([[OWN, 'own-token-fake']])),
  } as unknown as MetaAppSecretsRepo;
  const token = vi.fn(async () => INFO);
  const phone = vi.fn(async () => ({ status: 'CONNECTED', quality_rating: 'GREEN' }));
  const graph = { token, phone } as unknown as MetaGraph;
  return { check: new MetaAppsCheck(repo, secrets, graph), token, phone, secrets };
}

beforeEach(() => vi.stubEnv('WA_API_BASE', 'http://localhost:4010'));
afterEach(() => vi.unstubAllEnvs());

describe('MetaAppsCheck (docs/71 part 1)', () => {
  it("debug_token of the app's token at its version, each linked number by its token", async () => {
    const { check, token, phone } = setup();
    const out = await check.check(metaAppRow().id, NOW);
    expect(out.server_now).toBe('2026-12-16T12:00:00.000Z');
    expect(out.token).toEqual(INFO);
    const at = { base: 'http://localhost:4010', version: 'v23.0' };
    expect(token).toHaveBeenCalledWith({ ...at, token: 'app-token-fake' });
    expect(phone).toHaveBeenCalledWith({ ...at, token: 'own-token-fake', phoneNumberId: 'p-own' });
    expect(phone).toHaveBeenCalledWith({
      ...at,
      token: 'app-token-fake',
      phoneNumberId: 'p-shared',
    });
    expect(out.numbers.map((n) => [n.label, n.ok, n.status])).toEqual([
      ['own', true, 'CONNECTED'],
      ['shared', true, 'CONNECTED'],
    ]);
  });

  it("the numbers' own tokens are read once for all linked numbers", async () => {
    const { check, secrets } = setup();
    await check.check(metaAppRow().id, NOW);
    expect(secrets.numberTokens).toHaveBeenCalledTimes(1);
    expect(secrets.numberTokens).toHaveBeenCalledWith([OWN, SHARED]);
  });

  it('never returns a token: the answer has no saved value anywhere', async () => {
    const { check } = setup();
    const text = JSON.stringify(await check.check(metaAppRow().id, NOW));
    for (const t of ['app-token-fake', 'own-token-fake']) expect(text).not.toContain(t);
  });

  it('no app token: token null; a number without its own token is not ok and not called', async () => {
    const { check, token, phone } = setup({ appToken: '' });
    const out = await check.check(metaAppRow().id, NOW);
    expect(out.token).toBeNull();
    expect(token).not.toHaveBeenCalled();
    expect(phone).toHaveBeenCalledTimes(1);
    expect(out.numbers[1]).toMatchObject({ ok: false, status: null, quality_rating: null });
  });

  it('Graph not answering: token null and numbers not ok, never a 500', async () => {
    const { check, token, phone } = setup();
    token.mockResolvedValue(null as never);
    phone.mockResolvedValue(null as never);
    const out = await check.check(metaAppRow().id, NOW);
    expect(out.token).toBeNull();
    expect(out.numbers.every((n) => !n.ok)).toBe(true);
  });

  it('no WA_API_BASE: nothing is called', async () => {
    vi.stubEnv('WA_API_BASE', '');
    const { check, token, phone } = setup();
    const out = await check.check(metaAppRow().id, NOW);
    expect([out.token, token.mock.calls.length, phone.mock.calls.length]).toEqual([null, 0, 0]);
  });

  it('a missing app is 404', async () => {
    const { check } = setup({ row: null });
    await expect(check.check(metaAppRow().id, NOW)).rejects.toBeInstanceOf(NotFoundException);
  });
});
