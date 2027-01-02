import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { previewApp } from '@/modules/finance/stripe/renewals/preview/preview-app.fakes';
import { soldAt } from '@/modules/finance/stripe/renewals/preview/preview.fakes';

describe('GET /admin/package-renewals/preview: who may read it', () => {
  let t: Awaited<ReturnType<typeof previewApp>>;
  beforeAll(async () => {
    t = await previewApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('API_PUBLIC_URL', 'https://api.example.test');
    t.grants = {};
    t.packages(soldAt(28));
  });

  it('is for who manages the notifications: sales, teachers and families are refused', async () => {
    for (const asker of ['sales', 'teacher', 'guardian'] as const)
      expect([asker, (await t.get(asker)).statusCode]).toEqual([asker, 403]);
    expect(t.finished.lately).not.toHaveBeenCalled();
    expect((await t.get()).statusCode).toBe(200);
  });

  it('never a teacher, also when an admin gave the role this right: the list holds prices', async () => {
    t.grants.teacher = ['notifications.manage'];
    expect((await t.get('teacher')).statusCode).toBe(403);
    expect(t.finished.lately).not.toHaveBeenCalled();
    t.grants.sales = ['notifications.manage'];
    expect((await t.get('sales')).statusCode).toBe(200);
  });
});
