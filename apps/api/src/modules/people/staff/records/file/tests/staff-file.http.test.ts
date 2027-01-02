import { aPaperKind } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { staffApp, type StaffApp } from '@/modules/people/staff/records/tests/staff-records.fakes';
import {
  contractRow,
  facts,
  ID,
  person,
} from '@/modules/people/staff/records/tests/staff-records.rows';

const URL = `/hr/staff/${ID.member}`;
const LEADER = person({ id: ID.leader, name: 'سارة حسن', profile_id: ID.login });
const ROW = person({
  ...{ leader_id: ID.leader, department_id: ID.department, department_name: 'التدريس' },
  ...{ version: 4 },
});

describe('GET /hr/staff/:id', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.people.person.mockResolvedValue(ROW);
    t.people.named.mockResolvedValue([LEADER]);
    t.people.facts.mockResolvedValue([facts(ID.member)]);
    t.kinds.all.mockResolvedValue([aPaperKind('contract').build()]);
    t.contracts.ofMember.mockResolvedValue([contractRow()]);
  });

  const read = (token: 'admin' | 'person' = 'admin') => t.call({ method: 'GET', url: URL, token });

  it('gives the whole file to somebody with every right', async () => {
    const { status, body } = await read();
    expect(status).toBe(200);
    expect(body).toEqual({
      ...{ id: ID.member, name: 'هدى سمير', avatar_url: null, role: 'teacher', job_title: null },
      ...{ version: 4, teacher_id: null, profile_id: null, phone_e164: '+966500000101' },
      department: { id: ID.department, name: 'التدريس' },
      manager: { id: ID.leader, name: 'سارة حسن', avatar_url: null },
      manager_id: null,
      ...{ work_kind: 'employee', lives_abroad: false, started_on: '2026-01-04' },
      ...{ ended_on: null, end_kind: null },
      contracts: [
        {
          ...{ id: ID.contract, kind: 'open', paid_by: 'lesson', from_day: '2026-01-04' },
          ...{ until_day: null, trial_until: null, notice_days: null },
          ...{ registered_no: null, registered_on: null, state: 'valid', days_left: null },
        },
      ],
      papers: { state: 'missing', count: 1 },
    });
  });

  it('says whose choice the leader is: their own, or nobody beside the one of the department', async () => {
    expect((await read()).body).toMatchObject({ manager: { id: ID.leader }, manager_id: null });
    t.people.person.mockResolvedValue({ ...ROW, manager_id: ID.leader });
    const { body } = await read();
    expect(body).toMatchObject({ manager: { id: ID.leader }, manager_id: ID.leader });
  });

  it('leaves out the contracts without staff.read, and does not read them', async () => {
    t.holds('staff.papers');
    const { body } = await read('person');
    expect(Object.keys(body)).toContain('papers');
    expect(Object.keys(body)).not.toContain('contracts');
    expect(t.contracts.ofMember).not.toHaveBeenCalled();
  });

  it('leaves out the papers without staff.papers, and does not read them', async () => {
    t.holds('staff.read');
    const { body } = await read('person');
    expect(Object.keys(body)).toContain('contracts');
    expect(Object.keys(body)).not.toContain('papers');
    expect(t.people.facts).not.toHaveBeenCalled();
  });

  it('gives a leader the file of one of the own people without either', async () => {
    t.holds();
    t.people.ofLogin.mockResolvedValue(LEADER);
    const { status, body } = await read('person');
    expect([status, body.name]).toEqual([200, 'هدى سمير']);
    expect(Object.keys(body)).not.toEqual(expect.arrayContaining(['contracts']));
    expect(Object.keys(body)).not.toEqual(expect.arrayContaining(['papers']));
  });

  it.each([
    ['a file that is not there', null],
    ["another leader's person", person({ leader_id: ID.top })],
    ['somebody nobody leads', person()],
  ])('answers a leader 404 for %s', async (_what, row) => {
    t.holds();
    t.people.ofLogin.mockResolvedValue(LEADER);
    t.people.person.mockResolvedValue(row);
    expect(await read('person')).toMatchObject({ status: 404, body: { code: 'staff_not_found' } });
    expect(t.contracts.ofMember).not.toHaveBeenCalled();
  });

  it('answers a person without a right 404 for their own file too', async () => {
    t.holds();
    t.people.ofLogin.mockResolvedValue(person({ profile_id: ID.login }));
    t.people.person.mockResolvedValue(person({ profile_id: ID.login }));
    expect(await read('person')).toMatchObject({ status: 404, body: { code: 'staff_not_found' } });
  });
});
