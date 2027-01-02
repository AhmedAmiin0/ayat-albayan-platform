import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { staffApp, type StaffApp } from './staff-records.fakes';
import { contractRow, ID, person } from './staff-records.rows';

const FILE = `/hr/staff/${ID.member}`;
const { id: _, updated_at: _at, ...CONTRACT } = contractRow();

const END = { ended_on: '2026-12-31', end_kind: 'other', version: 1 };

const READS = [
  { method: 'GET', url: '/hr/staff' },
  { method: 'GET', url: FILE },
  { method: 'GET', url: '/hr/me' },
] as const;
const WRITES = [
  { method: 'GET', url: '/hr/staff/candidates' },
  { method: 'POST', url: '/hr/staff/import', body: { people: [{ teacher_id: ID.teacher }] } },
  { method: 'POST', url: '/hr/staff', body: { own_name: 'هدى سمير' } },
  { method: 'PATCH', url: FILE, body: { version: 1, job_title: 'معلمة' } },
  { method: 'DELETE', url: FILE },
  { method: 'POST', url: `${FILE}/contracts`, body: CONTRACT },
  { method: 'PATCH', url: `${FILE}/contracts/${ID.contract}`, body: { notice_days: 30 } },
  { method: 'GET', url: `${FILE}/ending` },
  { method: 'POST', url: `${FILE}/end`, body: END },
  { method: 'DELETE', url: `${FILE}/end` },
  { method: 'GET', url: '/hr/departments' },
  { method: 'POST', url: '/hr/departments', body: { name: 'التدريس' } },
  { method: 'PATCH', url: `/hr/departments/${ID.department}`, body: { active: false } },
] as const;

describe('every route of the staff file', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  const nothingAsked = () => {
    const { people, kinds, openWork, members, contracts, departments, imports, audit } = t;
    for (const mocks of [people, kinds, openWork, members, contracts, departments, imports, audit])
      for (const asked of Object.values(mocks)) expect(asked).not.toHaveBeenCalled();
  };

  it.each([...READS, ...WRITES])(
    '$method $url is 404 with the part off, and asks nothing',
    async (route) => {
      t.reset(false);
      expect(await t.call(route)).toMatchObject({ status: 404, body: { code: 'hr_part_off' } });
      nothingAsked();
    },
  );

  it.each(WRITES)('$method $url is closed to a leader without a key', async (route) => {
    t.holds();
    t.people.ofLogin.mockResolvedValue(person({ id: ID.leader, profile_id: ID.login }));
    expect((await t.call({ ...route, token: 'person' })).status).toBe(403);
    nothingAsked();
  });

  it.each(READS)('$method $url answers a login that is not staff 404', async (route) => {
    t.holds();
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await t.call({ ...route, token: 'person' })).toMatchObject(gone);
  });
});
