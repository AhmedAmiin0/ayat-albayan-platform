import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffPapersRepo } from '@/modules/people/staff/papers/store/staff-papers.repo';
import {
  ID,
  identity,
  paperRow,
  PATH,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';

const REF = { memberId: ID.member, id: ID.paper };
const FILE = { path: PATH, mime: 'application/pdf', size: 120_000 } as const;
const PAPER = { kind_id: identity.id, title: null, valid_until: null, file: FILE };

const filters = (calls: ReturnType<typeof fakeDb>['calls']) =>
  calls.filter((c) => ['eq', 'is', 'in'].includes(c.method)).map((c) => c.args);

describe('StaffPapersRepo: reads', () => {
  it("lists a person's live papers, newest first", async () => {
    const { db, calls, argsOf } = fakeDb({ staff_papers: [{ data: [paperRow()] }] });
    expect(await new StaffPapersRepo(db).ofMember(ID.member)).toEqual([paperRow()]);
    expect(filters(calls)).toEqual([
      ['member_id', ID.member],
      ['deleted_at', null],
      ['replaced_by', null],
    ]);
    expect(argsOf('staff_papers', 'order')).toEqual(['created_at', { ascending: false }]);
  });

  it('lists the replaced ones that are still here on their own', async () => {
    const replaced = paperRow({ id: ID.foreign });
    const { db, calls } = fakeDb({ staff_papers: [{ data: [replaced] }] });
    expect(await new StaffPapersRepo(db).replacedOf(ID.member)).toEqual([replaced]);
    expect(filters(calls)).toEqual([
      ['member_id', ID.member],
      ['deleted_at', null],
    ]);
    const [not] = calls.filter((c) => c.method === 'not');
    expect(not?.args).toEqual(['replaced_by', 'is', null]);
  });

  it('finds a paper only as this member’s, and never a deleted one', async () => {
    const { db, calls } = fakeDb({ staff_papers: [{ data: null }] });
    expect(await new StaffPapersRepo(db).one(REF)).toBeNull();
    expect(filters(calls)).toEqual([
      ['id', ID.paper],
      ['member_id', ID.member],
      ['deleted_at', null],
    ]);
  });

  it('knows a file on a row in either store, a deleted row included', async () => {
    const { db, calls } = fakeDb({ staff_papers: [{ data: [{ id: ID.paper }] }, { data: [] }] });
    const repo = new StaffPapersRepo(db);
    expect([await repo.holdsFile(PATH), await repo.holdsFile(`minio:${PATH}`)]).toEqual([
      true,
      false,
    ]);
    const both = ['path', [PATH, `minio:${PATH}`]];
    expect(filters(calls)).toEqual([both, both]);
  });
});

describe('StaffPapersRepo: writes', () => {
  it('keeps a sent paper waiting', async () => {
    const { db, argsOf } = fakeDb({ staff_papers: [{ data: { id: ID.paper } }] });
    const id = await new StaffPapersRepo(db).send(ID.member, PAPER, ID.login);
    expect(id).toBe(ID.paper);
    expect(argsOf('staff_papers', 'insert')).toEqual([
      {
        ...{ member_id: ID.member, kind_id: identity.id, title: null, valid_until: null },
        ...{ ...FILE, created_by: ID.login },
      },
    ]);
  });

  it('adds an accepted paper in one call, with what it replaces', async () => {
    const { db, trips, argsOf } = fakeDb({ 'rpc:staff_paper_add': [{ data: ID.paper }] });
    const paper = { ...PAPER, contract_id: null, replaces: ID.foreign };
    expect(await new StaffPapersRepo(db).add(ID.member, paper, ID.admin)).toBe(ID.paper);
    expect(trips).toEqual(['rpc:staff_paper_add']);
    expect(argsOf('rpc:staff_paper_add', 'rpc')).toEqual([
      {
        ...{ p_member: ID.member, p_kind: identity.id, p_contract: null, p_path: PATH },
        ...{ p_mime: FILE.mime, p_size: FILE.size, p_title: null, p_day: null },
        ...{ p_replaces: ID.foreign, p_actor: ID.admin },
      },
    ]);
  });

  it.each([
    ['no day keeps the one the person wrote', {}, { p_set_day: false, p_day: null }],
    ['null takes it away', { valid_until: null }, { p_set_day: true, p_day: null }],
    ['a day sets it', { valid_until: '2027-06-30' }, { p_set_day: true, p_day: '2027-06-30' }],
  ])('accepts a paper: %s', async (_label, body, day) => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_paper_accept': [{ data: true }] });
    expect(await new StaffPapersRepo(db).accept(REF, body, ID.admin)).toBe(true);
    expect(argsOf('rpc:staff_paper_accept', 'rpc')).toEqual([
      { p_member: ID.member, p_paper: ID.paper, p_replaces: null, p_actor: ID.admin, ...day },
    ]);
  });

  it.each([
    ['waiting', true],
    ['accepted', false],
  ] as const)('claims a paper the page showed as %s', async (seen, p_waiting) => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_paper_claim': [{ data: false }] });
    expect(await new StaffPapersRepo(db).claim(REF, seen)).toBe(false);
    const asked = { p_member: ID.member, p_paper: ID.paper, p_waiting };
    expect(argsOf('rpc:staff_paper_claim', 'rpc')).toEqual([asked]);
  });

  it('hides a deleted paper in one call, only as this member’s', async () => {
    const { db, trips, argsOf } = fakeDb({ 'rpc:staff_paper_hide': [{}] });
    await new StaffPapersRepo(db).hide(REF);
    expect(trips).toEqual(['rpc:staff_paper_hide']);
    const asked = { p_member: ID.member, p_paper: ID.paper };
    expect(argsOf('rpc:staff_paper_hide', 'rpc')).toEqual([asked]);
  });
});

describe('StaffPapersRepo: what the database refuses', () => {
  const taken = { code: '23505', message: 'violates constraint "staff_papers_path_key"' };
  const raised = (message: string) => ({ code: 'P0001', message });

  it.each([
    ['a file already on a paper', taken, { status: 400, code: 'paper_not_uploaded' }],
    ['no contract', raised('paper_contract'), { status: 400, code: 'paper_contract_needed' }],
    ['a paper it may not replace', raised('paper_replaces'), REPLACES()],
  ])('adding: %s', async (_label, error, { status, code }) => {
    const { db } = fakeDb({ 'rpc:staff_paper_add': [{ error }] });
    const paper = { ...PAPER, contract_id: null, replaces: null };
    const adding = new StaffPapersRepo(db).add(ID.member, paper, ID.admin);
    await expect(adding).rejects.toMatchObject({ status, response: { code } });
  });

  it.each([
    ['a contract paper’s own day', 'paper_contract', { status: 400, code: 'paper_contract_day' }],
    ['a paper it may not replace', 'paper_replaces', REPLACES()],
  ])('accepting: %s', async (_label, message, { status, code }) => {
    const { db } = fakeDb({ 'rpc:staff_paper_accept': [{ error: raised(message) }] });
    const accepting = new StaffPapersRepo(db).accept(REF, {}, ID.admin);
    await expect(accepting).rejects.toMatchObject({ status, response: { code } });
  });
});

function REPLACES() {
  return { status: 400, code: 'paper_replaces_other' };
}
