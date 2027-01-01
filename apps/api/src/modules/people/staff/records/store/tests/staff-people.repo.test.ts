import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffPeopleRepo } from '@/modules/people/staff/records/store/staff-people.repo';

const M1 = 'f4000000-0000-4000-8000-000000000001';
const LEADER = 'f4000000-0000-4000-8000-000000000009';
const CLOCK = { now: new Date('2026-12-22T09:00:00.000Z'), tz: 'Asia/Riyadh' };
const PERSON = {
  ...{ id: M1, name: 'هدى سمير', phone_e164: '+966500000101', role: 'teacher' },
  ...{ teacher_id: null, profile_id: null, job_title: null, department_id: null },
  ...{
    department_name: null,
    manager_id: null,
    leader_id: LEADER,
    work_kind: 'employee',
    lives_abroad: null,
  },
  ...{ started_on: null, ended_on: null, end_kind: null, version: 3 },
};

const ASK = {
  ...{ leader: LEADER, search: 'هدى', digits: null, department: null, noDepartment: true },
  ...{ state: 'working' as const, ids: [M1], after: { name_key: 'هدي', id: M1 }, limit: 50 },
};

describe('StaffPeopleRepo', () => {
  it('sends the leader, the filters and the moment of the request to the page function', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_page': [{ data: [] }] });
    expect(await new StaffPeopleRepo(db).page(ASK, CLOCK)).toEqual([]);
    expect(argsOf('rpc:staff_page', 'rpc')).toEqual([
      {
        ...{ p_leader: LEADER, p_search: 'هدى', p_digits: null, p_department: null },
        ...{ p_no_department: true, p_state: 'working', p_ids: [M1] },
        ...{ p_now: '2026-12-22T09:00:00.000Z', p_tz: 'Asia/Riyadh' },
        ...{ p_after_name: 'هدي', p_after_id: M1, p_limit: 50 },
      },
    ]);
  });

  it('starts at the first name when no page came before', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_page': [{ data: [] }] });
    await new StaffPeopleRepo(db).page({ ...ASK, after: null }, CLOCK);
    expect(argsOf('rpc:staff_page', 'rpc')).toMatchObject([
      { p_after_name: null, p_after_id: null },
    ]);
  });

  it('reads one person, and nobody as null', async () => {
    const { db, calls } = fakeDb({ staff_people: [{ data: PERSON }, { data: null }] });
    const repo = new StaffPeopleRepo(db);
    expect(await repo.person(M1)).toEqual(PERSON);
    expect(await repo.person(LEADER)).toBeNull();
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['id', M1],
      ['id', LEADER],
    ]);
  });

  it('asks for the own manager beside the leader who counts', async () => {
    const { db, argsOf } = fakeDb({ staff_people: [{ data: { ...PERSON, manager_id: LEADER } }] });
    expect(await new StaffPeopleRepo(db).person(M1)).toMatchObject({ manager_id: LEADER });
    const [columns] = argsOf('staff_people', 'select') as [string];
    expect(columns.split(/,\s*/)).toEqual(expect.arrayContaining(['manager_id', 'leader_id']));
  });

  it('knows whether a teacher has a row, and reads no more of it than that', async () => {
    const { db, calls } = fakeDb({ staff_members: [{ data: { id: M1 } }, { data: null }] });
    const repo = new StaffPeopleRepo(db);
    expect([await repo.hasTeacher('t-1'), await repo.hasTeacher('t-2')]).toEqual([true, false]);
    expect(calls.filter((c) => c.method !== 'maybeSingle').map((c) => c.args)).toEqual([
      ...[['id'], ['teacher_id', 't-1']],
      ...[['id'], ['teacher_id', 't-2']],
    ]);
  });

  it("finds a login's own row by the login", async () => {
    const { db, argsOf } = fakeDb({ staff_people: [{ data: PERSON }] });
    expect(await new StaffPeopleRepo(db).ofLogin('login-1')).toEqual(PERSON);
    expect(argsOf('staff_people', 'eq')).toEqual(['profile_id', 'login-1']);
  });

  it('names people in one read, and asks nothing for none', async () => {
    const named = { id: M1, name: 'هدى سمير', teacher_id: null, profile_id: null };
    const { db, trips, argsOf } = fakeDb({ staff_people: [{ data: [named] }] });
    const repo = new StaffPeopleRepo(db);
    expect(await repo.named([])).toEqual([]);
    expect(trips).toEqual([]);
    expect(await repo.named([M1, M1])).toEqual([named]);
    expect(argsOf('staff_people', 'in')).toEqual(['id', [M1]]);
  });

  it('names more people than one address holds in more reads, and loses nobody', async () => {
    const people = Array.from({ length: 101 }, () => ({
      ...{ id: crypto.randomUUID(), name: 'اسم', teacher_id: null, profile_id: null },
    }));
    const { db, trips } = fakeDb({
      staff_people: [{ data: people.slice(0, 100) }, { data: people.slice(100) }],
    });
    expect(await new StaffPeopleRepo(db).named(people.map(({ id }) => id))).toEqual(people);
    expect(trips).toHaveLength(2);
  });

  it('counts nobody as zero', async () => {
    const { db } = fakeDb({ 'rpc:staff_counts': [{ data: [] }] });
    const none = { working: 0, away_today: 0 };
    expect(await new StaffPeopleRepo(db).counts(null, CLOCK)).toEqual(none);
  });

  it.each([
    ['everybody working', {}, false],
    ['everybody who has left', { left: true }, true],
  ])('asks the paper facts of %s', async (_label, who, p_left) => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_paper_facts': [{ data: [] }] });
    await new StaffPeopleRepo(db).facts({ leader: M1, ids: null, ...who }, CLOCK);
    expect(argsOf('rpc:staff_paper_facts', 'rpc')).toMatchObject([
      { p_leader: M1, p_ids: null, p_left },
    ]);
  });

  it('refuses paper facts that are not what the function promises', async () => {
    const { db } = fakeDb({ 'rpc:staff_paper_facts': [{ data: [{ member_id: M1 }] }] });
    const read = new StaffPeopleRepo(db).facts({ leader: null, ids: null }, CLOCK);
    await expect(read).rejects.toMatchObject({ status: 500 });
  });
});
