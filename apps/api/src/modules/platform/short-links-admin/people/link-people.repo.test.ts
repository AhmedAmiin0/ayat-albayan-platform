import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LinkPeopleRepo } from './link-people.repo';

describe('LinkPeopleRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ profiles: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new LinkPeopleRepo(db).byIds(['p1']))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ profiles: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new LinkPeopleRepo(db).byIds(['p1']))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('LinkPeopleRepo.owners: who made a managed link, for the owner filter', () => {
  it('asks for people joined to a managed link, one link each, by name, 200 at most', async () => {
    const rows = [{ id: 'p1', full_name: 'Sales One' }];
    const { db, calls } = fakeDb({ profiles: [{ data: rows }] });
    expect(await new LinkPeopleRepo(db).owners()).toEqual(rows);
    const argsOf = (method: string) => calls.filter((c) => c.method === method).map((c) => c.args);
    expect(String(argsOf('select')[0]?.[0])).toContain('short_links_created_by_fkey!inner');
    expect(argsOf('eq')).toEqual([['links.kind', 'managed']]);
    expect(argsOf('order')).toEqual([['full_name'], ['id']]);
    expect(argsOf('limit')).toEqual([[1, { referencedTable: 'links' }], [200]]);
  });

  it('a failed query is thrown, never an empty filter', async () => {
    const { db } = fakeDb({ profiles: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new LinkPeopleRepo(db).owners())).toMatchObject({ status: 500 });
  });
});
