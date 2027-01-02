import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import { messagingRoot } from '@/common/infra/test-root';
import { LessonPlacesModule } from '@/modules/teaching/booking/core/lesson-places/lesson-places.module';
import { LessonPlacePreviews } from '@/modules/teaching/booking/core/lesson-places/lesson-places.preview';
import { LessonPlaces } from '@/modules/teaching/booking/core/lesson-places/lesson-places.service';
import {
  ADDED,
  ADMIN,
  BODY,
  LESSON,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const PREVIEW = {
  ...{ remaining: 2, owner: false, family_told: true, package: null },
  has_files: { one: false, remaining: false },
};
const { counted: _counted, ...LEAVE } = BODY;
const places = {
  add: vi.fn(async () => ({ lessons: 2, family_told: true })),
  remove: vi.fn(async () => ({ lessons: 1, family_told: false })),
};
const previews = {
  students: vi.fn(async () => ({ students: [] })),
  preview: vi.fn(async () => PREVIEW),
};
const users = { admin: ADMIN, teacher: { ...ADMIN, role: 'teacher' as const } };

describe('the routes of a place on a booked lesson (R-SCH-13)', () => {
  let app: Awaited<ReturnType<typeof bootWith>>;
  beforeAll(async () => {
    const builder = Test.createTestingModule({ imports: [messagingRoot(LessonPlacesModule)] })
      .overrideProvider(LessonPlaces)
      .useValue(places)
      .overrideProvider(LessonPlacePreviews)
      .useValue(previews);
    app = await bootWith(builder, users);
  });
  afterAll(() => app.close());
  beforeEach(() => vi.clearAllMocks());

  const call = (path: string, payload?: object, who: keyof typeof users = 'admin') =>
    app.inject({
      method: payload ? 'POST' : 'GET',
      url: `/lessons/${LESSON}/${path}`,
      headers: { authorization: `Bearer ${who}` },
      ...(payload && { payload }),
    });
  const user = expect.objectContaining({ id: ADMIN.id });

  it('who is on the lesson', async () => {
    const res = await call('students');
    expect([res.statusCode, res.json()]).toEqual([200, { students: [] }]);
    expect(previews.students).toHaveBeenCalledWith(LESSON, user);
  });

  it('what the form shows before it is saved', async () => {
    const res = await call(`student-places?studentId=${ADDED}&action=add`);
    expect([res.statusCode, res.json()]).toEqual([200, PREVIEW]);
    const query = { studentId: ADDED, action: 'add' };
    expect(previews.preview).toHaveBeenCalledWith({ lessonId: LESSON, query, user });
  });

  it('adding and taking off answer 200 with what was done', async () => {
    const added = await call('students', BODY);
    expect([added.statusCode, added.json()]).toEqual([200, { lessons: 2, family_told: true }]);
    expect(places.add).toHaveBeenCalledWith({ lessonId: LESSON, body: BODY, user });
    const left = await call('students/remove', LEAVE);
    expect([left.statusCode, left.json()]).toEqual([200, { lessons: 1, family_told: false }]);
    expect(places.remove).toHaveBeenCalledWith({ lessonId: LESSON, body: LEAVE, user });
  });

  it('a body without the choice of money is 400, a teacher is 403, and nothing is written', async () => {
    expect((await call('students', LEAVE)).statusCode).toBe(400);
    expect((await call('students', BODY, 'teacher')).statusCode).toBe(403);
    expect((await call('students/remove', LEAVE, 'teacher')).statusCode).toBe(403);
    expect(places.add).not.toHaveBeenCalled();
    expect(places.remove).not.toHaveBeenCalled();
  });
});
