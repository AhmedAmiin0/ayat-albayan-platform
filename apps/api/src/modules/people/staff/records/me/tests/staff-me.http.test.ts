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
