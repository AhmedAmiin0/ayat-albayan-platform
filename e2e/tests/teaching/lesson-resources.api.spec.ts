import { expect, test } from '@playwright/test';
import { seedLesson, withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { call, tokenOf } from '../../support/sales/assistant-api';
import { PNG } from '../../support/sales/sales-money';
import {
  abrarTeacherId,
  familyWithLogin,
  uploadPicture,
  type Family,
  type ResourceList,
} from '../../support/teaching/lesson-resources';

// docs/72 Part 7 item 5 against the real API, database and storage: a resource uploaded by the
// teacher is visible to the student's family and refused to another family; the teacher's list
// never carries the family's phone; the insert enqueues lesson_resource.added; clients only read.

test.describe.serial('lesson resources (real API + database + storage)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let teacher = '';
  let mine: Family;
  let other: Family;
  let lessonId = '';
  let fileId = '';
  const portalOf = (family: Family) =>
    `/portal/students/${family.studentId}/lessons/${lessonId}/resources`;

  test.beforeAll(async () => {
    teacher = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    mine = await familyWithLogin('أ', 'mine');
    other = await familyWithLogin('ب', 'other');
    const startsAt = new Date(Date.now() + 2 * 86_400_000);
    const teacherId = await abrarTeacherId();
    lessonId = await seedLesson({ teacherId, studentId: mine.studentId, startsAt, minutes: 45 });
  });

  test('the teacher uploads a picture and adds a link, before the lesson starts', async ({
    request,
  }) => {
    const file = await uploadPicture(request, { token: teacher, lessonId });
    expect(file.status, JSON.stringify(file.body)).toBe(201);
    expect(file.path.startsWith(`${lessonId}/`)).toBe(true);
    expect(file.body.title).toBe('صفحة الحفظ');
    fileId = file.body.id;
    const body = { kind: 'link', title: 'سورة الملك', url: 'https://quran.com/67' };
    const path = `/teachers/me/lessons/${lessonId}/resources`;
    const link = await call(request, { token: teacher, method: 'POST', path, body });
    expect(link.status).toBe(201);
  });

  test('a path outside the lesson folder is refused', async ({ request }) => {
    const size = PNG.byteLength;
    const body = {
      kind: 'file',
      name: 'x.png',
      mime: 'image/png',
      size,
      path: `${mine.studentId}/x.png`,
    };
    const path = `/teachers/me/lessons/${lessonId}/resources`;
    const res = await call<{ code: string }>(request, {
      token: teacher,
      method: 'POST',
      path,
      body,
    });
    expect([res.status, res.body.code]).toEqual([400, 'resource_path']);
  });

  test('the student’s family sees both, and the picture opens from its signed link', async ({
    request,
  }) => {
    const path = portalOf(mine);
    const res = await call<ResourceList>(request, { token: mine.token, method: 'GET', path });
    expect(res.status).toBe(200);
    expect(res.body.items.map((i) => i.kind).sort()).toEqual(['file', 'link']);
    const picture = res.body.items.find((i) => i.id === fileId);
    expect(picture?.url).toBeTruthy();
    expect((await request.get(picture?.url ?? '')).status()).toBe(200);
  });

  test('another family is refused: 404 for the student and for the lesson', async ({ request }) => {
    for (const path of [portalOf(mine), portalOf(other)]) {
      const res = await call(request, { token: other.token, method: 'GET', path });
      expect(res.status).toBe(404);
    }
  });

  test('the teacher’s list carries no phone of the family, and no storage path', async ({
    request,
  }) => {
    const path = `/teachers/me/lessons/${lessonId}/resources`;
    const res = await call<ResourceList>(request, { token: teacher, method: 'GET', path });
    expect(res.status).toBe(200);
    const text = JSON.stringify(res.body);
    for (const phone of [mine.phone, other.phone]) {
      expect(phone).toMatch(/^\+\d{8,15}$/);
      expect(text).not.toContain(phone.slice(1));
    }
    expect(text).not.toMatch(/\+\d{8,15}/);
    expect(text).not.toContain('storage_path');
  });

  test('the insert enqueued lesson_resource.added under the resource id', async () => {
    const rows = await withSql(
      (sql) => sql<{ kind: string; lesson: string }[]>`select kind,
        payload ->> 'lesson_id' as lesson from public.domain_events where id = ${fileId}`,
    );
    expect(rows.map((r) => ({ kind: r.kind, lesson: r.lesson }))).toEqual([
      { kind: 'lesson_resource.added', lesson: lessonId },
    ]);
  });

  test('clients only read the table: the API is its one writer', async () => {
    const rows = await withSql(
      (sql) => sql<{ op: string; may: boolean }[]>`select op,
        has_any_column_privilege('authenticated', 'public.lesson_resources', op) as may
        from unnest(array['SELECT', 'INSERT', 'UPDATE']) as op`,
    );
    expect(rows.map((r) => [r.op, r.may])).toEqual([
      ['SELECT', true],
      ['INSERT', false],
      ['UPDATE', false],
    ]);
  });

  test('a deleted resource leaves every list; a repeat delete is a no-op', async ({ request }) => {
    const path = `/teachers/me/lesson-resources/${fileId}`;
    expect((await call(request, { token: teacher, method: 'DELETE', path })).status).toBe(204);
    expect((await call(request, { token: teacher, method: 'DELETE', path })).status).toBe(204);
    const list = { token: mine.token, method: 'GET' as const, path: portalOf(mine) };
    const res = await call<ResourceList>(request, list);
    expect(res.body.items.map((i) => i.kind)).toEqual(['link']);
  });
});
