import type { Permission } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { readerOf } from '@/common/settings/settings.fakes';
import { StaffAccess } from '@/modules/people/staff/records/access/staff-access';
import { StaffClock } from '@/modules/people/staff/records/access/staff-clock.settings';
import type { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const NOW = new Date('2026-12-22T09:00:00.000Z');
const NOBODY = { status: 404, response: { code: 'staff_not_found' } };

const caller = (...permissions: Permission[]): AuthUser => ({
  ...{ id: ID.login, email: null, role: 'teacher' as const },
  permissions,
});

function accessWith(rows: ReturnType<typeof person>[]) {
  vi.useFakeTimers({ now: NOW });
  const people = {
    person: vi.fn(async (id: string) => rows.find((r) => r.id === id) ?? null),
    ofLogin: vi.fn(async (login: string) => rows.find((r) => r.profile_id === login) ?? null),
  };
  const repo = people as unknown as StaffPeopleRepo;
  return { access: new StaffAccess(repo, readerOf(StaffClock)), people };
}

const LEADER = person({ id: ID.leader, profile_id: ID.login, leader_id: ID.top });
const OWN = person({ id: ID.member, leader_id: ID.leader });
const OTHER = person({ id: ID.other, leader_id: ID.top });
const TOP = person({ id: ID.top });

describe('who may read a staff file', () => {
  it.each(['staff.read', 'staff.papers'] as const)('%s opens everybody', async (key) => {
    const { access, people } = accessWith([OWN, OTHER]);
    expect((await access.toRead(caller(key), ID.other)).person).toEqual(OTHER);
    expect(people.ofLogin).not.toHaveBeenCalled();
  });

  it('a leader without a key opens the own people and nobody else', async () => {
    const { access } = accessWith([LEADER, OWN, OTHER, TOP]);
    const leader = caller();
    expect((await access.toRead(leader, ID.member)).person).toEqual(OWN);
    for (const id of [ID.other, ID.top, ID.leader, ID.nobody])
      await expect(access.toRead(leader, id)).rejects.toMatchObject(NOBODY);
  });

  it('a leader who has left opens nobody from the day after the last one', async () => {
    const until = (ended_on: string) => person({ ...LEADER, ended_on, end_kind: 'resigned' });
    const lastDay = accessWith([until('2026-12-22'), OWN]);
    expect((await lastDay.access.toRead(caller(), ID.member)).person).toEqual(OWN);
    const left = accessWith([until('2026-12-21'), OWN]);
    await expect(left.access.toRead(caller(), ID.member)).rejects.toMatchObject(NOBODY);
  });

  it('a stranger learns nothing, whether the row is there or not', async () => {
    const { access } = accessWith([OWN]);
    for (const id of [ID.member, ID.nobody])
      await expect(access.toRead(caller('students.read'), id)).rejects.toMatchObject(NOBODY);
    await expect(access.reader(caller('students.read'))).rejects.toMatchObject(NOBODY);
  });

  it('says which fields a caller may see, each by its own key', async () => {
    const { access } = accessWith([LEADER]);
    const sees = async (...keys: Permission[]) => (await access.reader(caller(...keys))).sees;
    const none = { contracts: false, papers: false, away: false };
    expect(await sees()).toEqual(none);
    expect(await sees('staff.read')).toEqual({ ...none, contracts: true });
    expect(await sees('staff.papers')).toEqual({ ...none, papers: true });
    expect(await sees('staff.leave')).toEqual({ ...none, away: true });
    expect(await sees('staff.read', 'staff.leave')).toEqual({
      ...{ contracts: true, papers: false, away: true },
    });
  });
});

describe('who may write a staff file', () => {
  it('staff.write reaches everybody; without it a file is not there', async () => {
    const { access } = accessWith([LEADER, OWN, OTHER]);
    expect(await access.toWrite(caller('staff.write'), ID.other)).toEqual(OTHER);
    await expect(access.toWrite(caller('staff.write'), ID.nobody)).rejects.toMatchObject(NOBODY);
    for (const key of ['staff.read', 'staff.papers'] as const)
      await expect(access.toWrite(caller(key), ID.member)).rejects.toMatchObject(NOBODY);
    await expect(access.toWrite(caller(), ID.member)).rejects.toMatchObject(NOBODY);
  });
});

describe('the own row', () => {
  it('is found by the login, also after the last day, and is nobody else’s', async () => {
    const left = person({ ...LEADER, ended_on: '2026-01-31', end_kind: 'other' });
    expect(await accessWith([left]).access.own(caller())).toEqual(left);
    await expect(accessWith([OWN]).access.own(caller())).rejects.toMatchObject(NOBODY);
  });
});
