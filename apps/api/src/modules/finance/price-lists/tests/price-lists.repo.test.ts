import { PRICE_TABLE_V1 } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PriceListsRepo } from '@/modules/finance/price-lists/price-lists.repo';

const COLUMNS = 'id, version, data, published_at, created_by, note';
const row = { id: 'l2', version: 2, data: {}, published_at: 'x', created_by: null, note: null };

describe('PriceListsRepo reads', () => {
  it('current: the highest version, explicit columns', async () => {
    const { db, argsOf, calls } = fakeDb({ price_lists: [{ data: row }] });
    expect(await new PriceListsRepo(db).current()).toEqual(row);
    expect(argsOf('price_lists', 'select')).toEqual([COLUMNS]);
    expect(argsOf('price_lists', 'order')).toEqual(['version', { ascending: false }]);
    expect(calls.some((c) => c.method === 'limit' && c.args[0] === 1)).toBe(true);
  });

  it('versions: newest first, bounded to 100 rows', async () => {
    const { db, argsOf } = fakeDb({ price_lists: [{ data: [row] }] });
    expect(await new PriceListsRepo(db).versions()).toEqual([row]);
    expect(argsOf('price_lists', 'range')).toEqual([0, 99]);
    expect(argsOf('price_lists', 'order')).toEqual(['version', { ascending: false }]);
  });

  it('byId: one version or null', async () => {
    const { db, argsOf } = fakeDb({ price_lists: [{ data: null }] });
    expect(await new PriceListsRepo(db).byId('l9')).toBeNull();
    expect(argsOf('price_lists', 'eq')).toEqual(['id', 'l9']);
  });

  it('a read error is thrown', async () => {
    const { db } = fakeDb({ price_lists: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new PriceListsRepo(db).current()).rejects.toThrow(/boom/);
  });
});

describe('PriceListsRepo.publish', () => {
  it('calls publish_price_list with the actor and request; an empty note is sent as empty', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:publish_price_list': [{ data: row }] });
    const input = { data: PRICE_TABLE_V1, note: undefined, actorId: 'a1', requestId: 'r1', basedOn: 'v1' };
    expect(await new PriceListsRepo(db).publish(input)).toEqual(row);
    expect(argsOf('rpc:publish_price_list', 'rpc')).toEqual([
      { p_data: PRICE_TABLE_V1, p_note: '', p_actor: 'a1', p_request: 'r1', p_based_on: 'v1' },
    ]);
  });

  it('a draft copied from an older version is 409 price_list_stale', async () => {
    const error = { code: 'P0001', message: 'price_list_stale', details: '', hint: '' };
    const { db } = fakeDb({ 'rpc:publish_price_list': [{ data: null, error }] });
    const input = { data: PRICE_TABLE_V1, note: 'x', actorId: 'a1', requestId: 'r1', basedOn: 'v1' };
    await expect(new PriceListsRepo(db).publish(input)).rejects.toMatchObject({ status: 409 });
  });
});

describe('PriceListsRepo student pins', () => {
  it('studentPin reads the student and its pinned version', async () => {
    const pin = { id: 's1', price_list_id: 'l1' };
    const { db, argsOf } = fakeDb({ students: [{ data: pin }] });
    expect(await new PriceListsRepo(db).studentPin('s1')).toEqual(pin);
    expect(argsOf('students', 'select')).toEqual(['id, price_list_id']);
  });

  it('pinIfUnset only writes a student with no version yet (atomic first pin)', async () => {
    const { db, calls } = fakeDb({ students: [{}] });
    await new PriceListsRepo(db).pinIfUnset('s1', 'l2');
    const methods = calls.filter((c) => c.table === 'students').map((c) => [c.method, c.args]);
    expect(methods).toEqual([
      ['update', [{ price_list_id: 'l2' }]],
      ['eq', ['id', 's1']],
      ['is', ['price_list_id', null]],
    ]);
  });

  it('setStudentPlan: true when the student was moved, false when there is no such student', async () => {
    const { db } = fakeDb({ students: [{ data: { id: 's1' } }, { data: null }] });
    const repo = new PriceListsRepo(db);
    expect(await repo.setStudentPlan('s1', 'l1')).toBe(true);
    expect(await repo.setStudentPlan('s2', 'l1')).toBe(false);
  });
});
