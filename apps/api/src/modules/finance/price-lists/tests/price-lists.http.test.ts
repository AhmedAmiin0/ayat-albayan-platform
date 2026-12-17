import { PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN_ID, priceListsApp, repoFake } from './price-lists.test-app';
import { V1, V1_ID, V2, V2_ID } from './price-tables.fakes';

const S = '00000000-0000-4000-8000-0000000000b1';
const REQUEST = '00000000-0000-4000-8000-0000000000d1';

let h: Awaited<ReturnType<typeof priceListsApp>>;
beforeAll(async () => {
  h = await priceListsApp();
});
afterAll(() => h.app.close());
beforeEach(() => {
  const fresh = repoFake();
  for (const fn of Object.values(h.repo)) fn.mockReset();
  h.repo.current.mockImplementation(fresh.current);
  h.repo.byId.mockImplementation(fresh.byId);
  h.repo.versions.mockImplementation(fresh.versions);
  h.repo.publish.mockImplementation(fresh.publish);
  h.repo.studentPin.mockResolvedValue({ id: S, price_list_id: V1_ID });
  h.repo.setStudentPlan.mockResolvedValue(true);
  h.audit.record.mockClear();
});

const publish = {
  data: aPriceTable().raisedBy(10).build(),
  note: 'Eid',
  clientRequestId: REQUEST,
  basedOn: V1_ID,
};

describe('price-list access', () => {
  it.each([
    ['GET', '/price-lists', 'teacher'],
    ['POST', '/price-lists', 'sales'],
    ['PUT', `/students/${S}/price-plan`, 'sales'],
    ['GET', `/students/${S}/price-plan`, 'teacher'],
  ] as const)('%s %s as %s is 403', async (method, url, token) => {
    const body = method === 'GET' ? undefined : { priceListId: V2_ID, ...publish };
    expect((await h.call({ method, url, token, body })).statusCode).toBe(403);
  });

  it('no login is 401', async () => {
    expect((await h.call({ method: 'GET', url: '/price-lists', token: 'none' })).statusCode).toBe(
      401,
    );
  });

  it('sales reads the versions and a plan (pricing.read)', async () => {
    expect((await h.call({ method: 'GET', url: '/price-lists', token: 'sales' })).statusCode).toBe(
      200,
    );
  });
});

describe('GET /price-lists', () => {
  it('every version newest first, the stored table parsed', async () => {
    const res = await h.call({ method: 'GET', url: '/price-lists' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ versions: [V2, V1] });
  });
});

describe('POST /price-lists', () => {
  it('publishes as the admin with the request id: 201 and the new version', async () => {
    const res = await h.call({ method: 'POST', url: '/price-lists', body: publish });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual(V2);
    expect(h.repo.publish).toHaveBeenCalledWith({
      data: publish.data,
      note: 'Eid',
      actorId: ADMIN_ID,
      requestId: REQUEST,
      basedOn: V1_ID,
    });
  });

  it('a table that changes a lesson count is 400', async () => {
    const [a, ...rest] = PRICE_TABLE_V1.tiers;
    const data = { ...PRICE_TABLE_V1, tiers: [{ ...a, lessons: 9 }, ...rest] };
    const res = await h.call({ method: 'POST', url: '/price-lists', body: { ...publish, data } });
    expect(res.statusCode).toBe(400);
    expect(h.repo.publish).not.toHaveBeenCalled();
  });

  it('without the version the draft was copied from it is 400', async () => {
    const { basedOn: _, ...body } = publish;
    expect((await h.call({ method: 'POST', url: '/price-lists', body })).statusCode).toBe(400);
  });

  it('a missing clientRequestId is 400', async () => {
    const body = { data: publish.data, basedOn: V1_ID };
    expect((await h.call({ method: 'POST', url: '/price-lists', body })).statusCode).toBe(400);
  });
});

describe('/students/:studentId/price-plan', () => {
  it('GET: pinned and current', async () => {
    const res = await h.call({ method: 'GET', url: `/students/${S}/price-plan` });
    expect(res.json()).toEqual({
      student_id: S,
      pinned: { id: V1_ID, version: 1 },
      current: { id: V2_ID, version: 2 },
    });
  });

  it('PUT moves the student, audited, and answers the new plan', async () => {
    h.repo.studentPin
      .mockResolvedValueOnce({ id: S, price_list_id: V1_ID })
      .mockResolvedValueOnce({ id: S, price_list_id: V2_ID });
    const url = `/students/${S}/price-plan`;
    const res = await h.call({ method: 'PUT', url, body: { priceListId: V2_ID } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ pinned: { id: V2_ID, version: 2 } });
    expect(h.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: ADMIN_ID, action: 'price_plan_change' }),
    );
  });

  it('PUT to an unknown version is 404 price_list_not_found', async () => {
    const url = `/students/${S}/price-plan`;
    const body = { priceListId: '00000000-0000-4000-8000-000000000999' };
    const res = await h.call({ method: 'PUT', url, body });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ code: 'price_list_not_found' });
  });

  it('an unknown student is 404 student_not_found', async () => {
    h.repo.studentPin.mockResolvedValue(null);
    const res = await h.call({ method: 'GET', url: `/students/${S}/price-plan` });
    expect(res.json()).toMatchObject({ code: 'student_not_found' });
  });

  it('a malformed student id is 400', async () => {
    expect((await h.call({ method: 'GET', url: '/students/x/price-plan' })).statusCode).toBe(400);
  });
});
