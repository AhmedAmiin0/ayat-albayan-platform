import type { Permission } from '@ab/catalog';
import { teacherFixture } from '@ab/shared/testing';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import { DB } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { featureRoot } from '@/common/infra/test-root';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { TeachersModule } from './teachers.module';
import { TeachersRepo } from './teachers.repo';

// A sign-in code goes to the number of the teacher's record, and whoever signs in reads that
// person's papers, so another number asks the rule of the staff file (docs/81-hr.md §4).

const OFFICE = { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'sales' } as const;
const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const LOGIN = 'b0000000-0000-4000-8000-000000000002';
const NUMBER = '+201000000001';
const OTHER = '+201000000002';
const EDITS: Permission[] = ['teachers.read', 'teachers.write'];

const teachers = { get: vi.fn(), update: vi.fn(), photo: async () => null };

describe('another number for a teacher with a staff file', () => {
  let app: NestFastifyApplication;
  let held: Permission[];
  let isPartOn: boolean;
  let fake: ReturnType<typeof fakeDb>;
  const settings = {
    ...fakeSettings(),
    all: () => fakeSettings({ hr_enabled: true, hr_staff_file_enabled: isPartOn }).all(),
  };
  const teacher = (profile_id: string | null) =>
    teachers.get.mockResolvedValue({
      ...teacherFixture({ id: ID }),
      phone_e164: NUMBER,
      profile_id,
    });
  const isOnFile = (yes: boolean) =>
    (fake = fakeDb({ staff_members: [{ data: yes ? { id: 'm1' } : null }] }));
  const patch = async (payload: object) => {
    const headers = { authorization: 'Bearer office' };
    const res = await app.inject({ method: 'PATCH', url: `/teachers/${ID}`, payload, headers });
    return [res.statusCode, res.json().code];
  };

  beforeAll(async () => {
    const builder = Test.createTestingModule({ imports: [featureRoot(TeachersModule)] })
      .overrideProvider(TeachersRepo)
      .useValue(teachers)
      .overrideProvider(SettingsService)
      .useValue(settings)
      .overrideProvider(DB)
      .useValue({ from: (table: string) => fake.db.from(table as 'teachers') });
    app = await bootWith(builder, { office: OFFICE }, async () => held);
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    [held, isPartOn] = [EDITS, true];
    isOnFile(true);
    teacher(null);
    teachers.update.mockResolvedValue({ ...teacherFixture({ id: ID }), profile_id: null });
  });

  it.each([
    ['without a login', null],
    ['with a login', LOGIN],
  ])('needs staff.papers for a teacher %s, and writes nothing without it', async (_, login) => {
    teacher(login);
    const refused = [403, 'permission_not_held'];
    expect(await patch({ phone_e164: OTHER, username: 'omar', rate_60: 1 })).toEqual(refused);
    isOnFile(true);
    expect(await patch({ phone_e164: null })).toEqual(refused);
    expect(teachers.update).not.toHaveBeenCalled();
    expect(fake.argsOf('profiles', 'update')).toBeUndefined();
  });

  it('goes through with staff.papers', async () => {
    held = [...EDITS, 'staff.papers'];
    expect(await patch({ phone_e164: OTHER })).toEqual([200, undefined]);
    expect(teachers.update).toHaveBeenCalledWith(ID, { phone_e164: OTHER });
  });

  it('asks nothing more for a teacher who has no staff file', async () => {
    isOnFile(false);
    expect(await patch({ phone_e164: OTHER })).toEqual([200, undefined]);
  });

  it('asks nothing when the number stays or is not sent', async () => {
    expect(await patch({ phone_e164: NUMBER, rate_60: 1 })).toEqual([200, undefined]);
    expect(await patch({ rate_60: 1 })).toEqual([200, undefined]);
    expect(fake.trips).not.toContain('staff_members');
  });

  it('leaves their own number to the teacher', async () => {
    teacher(OFFICE.id);
    expect(await patch({ phone_e164: OTHER })).toEqual([200, undefined]);
  });

  it('changes nothing while the part is off', async () => {
    isPartOn = false;
    expect(await patch({ phone_e164: OTHER })).toEqual([200, undefined]);
    expect(fake.trips).not.toContain('staff_members');
  });

  it('answers 404 for a teacher who is not there', async () => {
    teachers.get.mockResolvedValue(null);
    expect((await patch({ phone_e164: OTHER }))[0]).toBe(404);
    expect(teachers.update).not.toHaveBeenCalled();
  });
});
