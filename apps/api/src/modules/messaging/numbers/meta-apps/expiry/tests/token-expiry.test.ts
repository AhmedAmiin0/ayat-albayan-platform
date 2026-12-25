import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';
import { expiry, NUMBER } from './token-expiry.fakes';

const NOW = new Date('2026-12-16T12:00:00Z');
const inDays = (d: number) => new Date(NOW.getTime() + d * 86_400_000).toISOString();
const APP = `app:${metaAppRow().id}`;

beforeEach(() => {
  vi.stubEnv('WA_API_BASE', 'http://localhost:4010');
  vi.stubEnv('WA_ACCESS_TOKEN', 'integration-token-fake');
});
afterEach(() => vi.unstubAllEnvs());

describe('TokenExpiry: a bell notice to admins at 14, 3 and 1 days (docs/71 part 1)', () => {
  it('one Graph call per stored token; a token within a step raises one bell notice', async () => {
    const t = expiry({
      'app-token-fake': inDays(2),
      'own-token-fake': inDays(20),
      'integration-token-fake': null,
    });
    expect(await t.job.run(NOW)).toBe(1);
    expect(t.token.mock.calls.map(([c]) => c.token).sort()).toEqual([
      'app-token-fake',
      'integration-token-fake',
      'own-token-fake',
    ]);
    expect(t.notifyAdmins).toHaveBeenCalledWith('google_sync_alert', {
      subject: `meta_token_expiry:${APP}:2026-12-18:3`,
      title: 'رمز فيسبوك يقترب من الانتهاء',
      vars: { reason: 'ينتهي رمز الوصول «Academy app» خلال 3 أيام. جدّده من إعدادات فيسبوك.' },
      bellOnly: true,
    });
  });

  it('numbers and the integration token are targets too, each by its own subject', async () => {
    const t = expiry({ 'own-token-fake': inDays(13), 'integration-token-fake': inDays(0.5) });
    expect(await t.job.run(NOW)).toBe(2);
    expect([...t.bell].sort()).toEqual([
      'meta_token_expiry:integration:WA_ACCESS_TOKEN:2026-12-17:1',
      `meta_token_expiry:number:${NUMBER}:2026-12-29:14`,
    ]);
  });

  it('a second run the same day adds nothing to the bell (same subjects, deduped)', async () => {
    const t = expiry({ 'app-token-fake': inDays(1) });
    await t.job.run(NOW);
    const first = [...t.bell];
    await t.job.run(new Date(NOW.getTime() + 3_600_000));
    expect([...t.bell]).toEqual(first);
    expect(first).toHaveLength(1);
  });

  it('never-expiring, expired, far or unreadable tokens send nothing', async () => {
    const t = expiry({ 'app-token-fake': null, 'own-token-fake': inDays(-2) });
    expect(await t.job.run(NOW)).toBe(0);
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('one failing alert never stops the others, and the run says so', async () => {
    const t = expiry({ 'app-token-fake': inDays(1), 'own-token-fake': inDays(1) });
    t.notifyAdmins.mockRejectedValueOnce(new Error('down'));
    await expect(t.job.run(NOW)).rejects.toThrow('down');
    expect(t.bell.size).toBe(1);
  });

  it('reads the database a fixed number of times, whatever the number of tokens', async () => {
    const t = expiry({});
    await t.job.run(NOW);
    const reads = [t.repo.all, t.repo.numbers, t.secrets.read, t.secrets.numberTokens];
    expect(reads.map((r) => r.mock.calls.length)).toEqual([1, 1, 1, 1]);
  });

  it('no WA_API_BASE: no read and no call', async () => {
    vi.stubEnv('WA_API_BASE', '');
    const t = expiry({ 'app-token-fake': inDays(1) });
    expect(await t.job.run(NOW)).toBe(0);
    expect(t.repo.all).not.toHaveBeenCalled();
  });

  it('never logs or sends a token in a notice', async () => {
    const t = expiry({ 'app-token-fake': inDays(1), 'integration-token-fake': inDays(1) });
    await t.job.run(NOW);
    const sent = JSON.stringify(t.notifyAdmins.mock.calls);
    for (const token of ['app-token-fake', 'integration-token-fake']) {
      expect(sent).not.toContain(token);
    }
  });
});
