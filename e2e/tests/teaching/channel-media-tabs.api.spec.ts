import { expect, test } from '@playwright/test';
import type { ChannelMediaPage } from '@ab/shared';
import { withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { seedPortalFamily } from '../../support/people/family-portal';
import { call, tokenOf } from '../../support/sales/assistant-api';

// The chat's saved media (docs/72 Part 7 item 6): a photo sent in the chat and a link the teacher
// attached to a lesson both list in the tabs, read as the teacher over the real API and database.
// The family named the photo after a phone: the teacher never reads it. Invented names only.

const PHONE = '+201001234567';
const LINK = 'https://quran.com/67';

interface Seeded {
  studentId: string;
  lessonId: string;
}

/** The chat opened (subscribed, the lesson's teacher assigned), a photo in it, a lesson link. */
async function seedMedia(studentId: string): Promise<Seeded> {
  return withSql(async (sql) => {
    const [lesson] = await sql<{ id: string; teacher_id: string }[]>`
      select l.id, l.teacher_id from public.lessons l
      join public.lesson_students ls on ls.lesson_id = l.id
      where ls.student_id = ${studentId} and l.starts_at < now()
      order by l.starts_at desc limit 1`;
    if (!lesson) throw new Error('no past lesson seeded');
    await sql`update public.students set status = 'active', teacher_id = ${lesson.teacher_id}
      where id = ${studentId}`;
    await sql`insert into public.channel_messages
        (channel_id, sender_role, body, kind, attachment_path, attachment_mime, attachment_size,
          attachment_name)
      select c.id, 'guardian', '', 'photo', c.id || '/e2e-page.jpg', 'image/jpeg', 2048,
        ${`صفحة الحفظ ${PHONE}.jpg`}
      from public.student_channels c where c.student_id = ${studentId}`;
    await sql`insert into public.lesson_resources (lesson_id, teacher_id, kind, title, url)
      select l.id, l.teacher_id, 'link', 'شرح سورة الملك', ${LINK}
      from public.lessons l where l.id = ${lesson.id}`;
    return { studentId, lessonId: lesson.id };
  });
}

const items = (page: ChannelMediaPage) => page.groups.flatMap((g) => g.items);

test.describe.serial('the media tabs list it (API + DB)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let seeded: Seeded | undefined;
  let teacher = '';

  test.beforeAll(async () => {
    const family = await seedPortalFamily();
    seeded = await seedMedia(family.first.id);
    teacher = await tokenOf(USERS.teacher.email, USERS.teacher.password);
  });

  const media = (request: Parameters<typeof call>[0], query: string) => {
    if (!seeded) throw new Error('the seed did not run');
    const path = `/teachers/me/channels/${seeded.studentId}/media?${query}`;
    return call<ChannelMediaPage>(request, { token: teacher, method: 'GET', path });
  };

  test('the photo lists under «الصور», its phone-named file masked for the teacher', async ({
    request,
  }) => {
    const res = await media(request, 'tab=photos&group=by_date&tz=Asia%2FRiyadh');
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const [photo] = items(res.body);
    expect(photo?.source).toBe('message');
    expect(photo?.title).toContain('•••');
    expect(JSON.stringify(res.body)).not.toContain('1001234567');
  });

  test('the lesson link lists under «الروابط», grouped under its lesson', async ({ request }) => {
    const res = await media(request, 'tab=links&group=by_lesson');
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const group = res.body.groups.find((g) => g.lesson?.id === seeded?.lessonId);
    const link = group?.items.find((i) => i.source === 'resource');
    expect([link?.url, link?.lesson_id]).toEqual([LINK, seeded?.lessonId]);
  });

  test('another family’s student is not found, a bad tab refused', async ({ request }) => {
    const other = await call(request, {
      token: teacher,
      method: 'GET',
      path: '/teachers/me/channels/00000000-0000-4000-8000-000000000000/media?tab=photos',
    });
    expect(other.status).toBe(404);
    expect((await media(request, 'tab=videos')).status).toBe(400);
  });
});
