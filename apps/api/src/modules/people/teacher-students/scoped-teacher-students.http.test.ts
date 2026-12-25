import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import { DB } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { lesson, student, TEACHER, TEACHER_ID } from './teacher-students.fakes';
import { TeacherStudentsModule } from './teacher-students.module';

const RPC = 'rpc:teacher_student_ids';

/** Two students on her lessons, none assigned; the function names `theirs`. */
async function setup(on: boolean, theirs: string[]) {
  const fake = fakeDb({
    students: [{ data: [] }, { data: [student({ id: 's1' }), student({ id: 's7' })] }],
    lessons: [{ data: [lesson({ students: ['s1', 's7'] })] }],
    [RPC]: [{ data: theirs }],
  });
  const settings = { ...SETTING_DEFAULTS, hr_leave_lessons_enabled: on };
  const mod = await Test.createTestingModule({ imports: [featureRoot(TeacherStudentsModule)] })
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(async () => TEACHER)
    .overrideProvider(DB)
    .useValue(fake.db)
    .overrideProvider(SettingsService)
    .useValue({ all: vi.fn(async () => settings) })
    .overrideProvider(TeachersRepo)
    .useValue({ idByProfile: async () => TEACHER_ID })
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  await app.inject({
    method: 'GET',
    url: '/teachers/me/students?kind=subscribed',
    headers: { authorization: 'Bearer teacher' },
  });
  const read = fake.calls.filter((call) => call.table === 'students' && call.args[0] === 'id');
  return { app, read: read.map((call) => call.args[1]), asked: fake.trips.includes(RPC) };
}

describe('GET /teachers/me/students asks teacher_student_ids (docs/81 §5.10)', () => {
  let app: NestFastifyApplication | undefined;
  afterEach(() => app?.close());

  it('the part on: a student the function does not name is not read', async () => {
    const seen = await setup(true, ['s7']);
    ({ app } = seen);
    expect([seen.asked, seen.read]).toEqual([true, [['s7']]]);
  });

  it('the part off: everybody on her lessons, and the function is not asked', async () => {
    const seen = await setup(false, []);
    ({ app } = seen);
    expect([seen.asked, seen.read]).toEqual([false, [['s1', 's7']]]);
  });
});
