import { aPaperKind } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { facts, ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const TEACHING = { id: ID.department, name: 'التدريس' };
const OWN = person({
  ...{ profile_id: USERS.person.id, job_title: 'معلمة' },
  ...{ department_id: TEACHING.id, department_name: TEACHING.name },
});

describe('GET /hr/me', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  const me = () => t.call({ method: 'GET', url: '/hr/me', token: 'person' });

  it('answers the own job, the departments one leads and the state of the own papers', async () => {
    t.people.ofLogin.mockResolvedValue(OWN);
    t.departments.ledBy.mockResolvedValue([TEACHING]);
    t.kinds.all.mockResolvedValue([aPaperKind('identity').build()]);
    t.people.facts.mockResolvedValue([facts(ID.member)]);
    expect(await me()).toEqual({
      status: 200,
      body: {
        ...{ id: ID.member, name: 'هدى سمير', avatar_url: null, role: 'teacher' },
        ...{ job_title: 'معلمة', department: TEACHING, leads: [TEACHING] },
        papers: { state: 'missing', count: 1 },
      },
    });
    expect(t.people.ofLogin).toHaveBeenCalledWith(USERS.person.id);
    expect(t.departments.ledBy).toHaveBeenCalledWith(ID.member);
    expect(t.people.facts.mock.calls[0]?.[0]).toEqual({ leader: null, ids: [ID.member] });
  });

  describe('the contract, which only the office adds', () => {
    const identity = aPaperKind('identity').build();
    const contract = aPaperKind('contract').build();
    const held = (kind_id: string, valid_until: string | null) => ({
      ...{ kind_id, contract_id: null, valid_until },
      accepted_at: '2026-01-04T08:00:00+00:00',
    });
    const papersOf = async (papers: ReturnType<typeof held>[]) => {
      t.people.ofLogin.mockResolvedValue(OWN);
      t.kinds.all.mockResolvedValue([contract, identity]);
      t.people.facts.mockResolvedValue([facts(ID.member, { papers })]);
      return (await me()).body.papers;
    };

    it('is not counted as missing: the person has no way to send it', async () => {
      expect(await papersOf([])).toEqual({ state: 'missing', count: 1 });
      expect(await papersOf([held(identity.id, null)])).toEqual({ state: 'complete' });
    });

    it('is still told once it ended', async () => {
      const papers = [held(identity.id, null), held(contract.id, '2020-01-01')];
      expect(await papersOf(papers)).toMatchObject({
        ...{ state: 'ended', kind: { name_ar: contract.name_ar } },
      });
    });
  });

  it('is 404 for a login with no staff row, and asks nothing more', async () => {
    expect(await me()).toMatchObject({ status: 404, body: { code: 'staff_not_found' } });
    expect(t.departments.ledBy).not.toHaveBeenCalled();
    expect(t.people.facts).not.toHaveBeenCalled();
  });

  it('still answers somebody whose last day is over', async () => {
    t.people.ofLogin.mockResolvedValue({ ...OWN, ended_on: '2026-01-31', end_kind: 'resigned' });
    expect(await me()).toMatchObject({
      ...{ status: 200, body: { leads: [], papers: { state: 'complete' } } },
    });
  });

  it('needs somebody signed in', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/hr/me' });
    expect(res.statusCode).toBe(401);
    expect(t.people.ofLogin).not.toHaveBeenCalled();
  });
});
