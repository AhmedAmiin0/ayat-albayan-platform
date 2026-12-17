import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { priceListsApp } from './price-lists.test-app';
import { V1_ID } from './price-tables.fakes';

const MINE = '00000000-0000-4000-8000-0000000000e1';
const OTHER = '00000000-0000-4000-8000-0000000000e2';
const url = (id: string) => `/students/${id}/price-plan`;

describe('GET /students/:studentId/price-plan while the sales ownership rule enforces', () => {
  let h: Awaited<ReturnType<typeof priceListsApp>>;
  beforeAll(async () => {
    h = await priceListsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.rule.scope.mockResolvedValue({ studentIds: [MINE], guardianIds: [] });
    h.repo.studentPin.mockReset();
    h.repo.studentPin.mockImplementation(async () => ({ id: MINE, price_list_id: V1_ID }));
  });

  it("another family's student is 403 not_your_student, nothing read", async () => {
    const res = await h.call({ method: 'GET', url: url(OTHER), token: 'sales' });
    expect([res.statusCode, res.json<{ code: string }>().code]).toEqual([403, 'not_your_student']);
    expect(h.repo.studentPin).not.toHaveBeenCalled();
  });

  it('her own student opens', async () => {
    const res = await h.call({ method: 'GET', url: url(MINE), token: 'sales' });
    expect(res.statusCode).toBe(200);
  });

  it('the admin opens any student', async () => {
    const res = await h.call({ method: 'GET', url: url(OTHER), token: 'admin' });
    expect(res.statusCode).toBe(200);
  });
});
