import { createHash, randomBytes } from 'node:crypto';
import type { Browser, BrowserContextOptions, Page, Response } from '@playwright/test';
import { z } from 'zod';
import { ar, expect } from '../core/fixtures';
import { resetAbrar, withSql } from '../core/schedule';
import { seedPackageStudent } from '../finance/money';
import { guardianSignIn } from '../people/family-portal';
import { roomPage } from './classroom-live';
import { expectStageReady, mushaf } from './mushaf';
import { installProbe } from './mushaf-probe';

// A lesson running now in our LiveKit classroom, and the three people of docs/73: the teacher
// (staff login), the student (the lesson's guest link) and the guardian (family portal).

export const MEET_LINK = 'https://meet.jit.si/ayat-e2e-abrar';

export interface LiveLesson {
  lessonId: string;
  studentId: string;
}

/** Points the lesson at our classroom (no link) or at Meet. */
export async function setMeetLink(lessonId: string, link: string | null): Promise<void> {
  await withSql(
    (sql) => sql`
    update public.lessons set meeting_link = ${link} where id = ${lessonId}`,
  );
}

/** Abrar's lesson that started today and is still running, with one paid student. */
export async function seedLiveLesson(student: string): Promise<LiveLesson> {
  const teacherId = await resetAbrar();
  const guardian = `أسرة ${student}`;
  const seed = await seedPackageStudent({ teacherId, paid: true, guardian, student });
  await setMeetLink(seed.todayLessonId, null);
  return { lessonId: seed.todayLessonId, studentId: seed.studentId };
}

/** The running lesson of a portal family's student. */
export async function runningLessonOf(studentId: string): Promise<string> {
  const rows = await withSql(
    (sql) => sql<{ id: string }[]>`
    select l.id from public.lessons l join public.lesson_students ls on ls.lesson_id = l.id
    where ls.student_id = ${studentId} and l.starts_at <= now() and l.ends_at > now()`,
  );
  const [row] = rows;
  if (!row) throw new Error('no running lesson');
  return row.id;
}

/** A guest link of the lesson, as the copy button makes it (only its sha256 is stored). */
export async function guestLink(lessonId: string): Promise<string> {
  const token = randomBytes(24).toString('base64url');
  const hash = createHash('sha256').update(token).digest('hex');
  await withSql(
    (sql) => sql`
    insert into public.lesson_join_links (lesson_id, token_hash, expires_at)
    values (${lessonId}, ${hash}, now() + interval '3 hours')`,
  );
  return `/join/${token}`;
}

/** The teacher in /classroom/<lesson>, probe installed. */
export async function openTeacher(browser: Browser, lessonId: string): Promise<Page> {
  const page = await roomPage(browser, 'teacher');
  await installProbe(page);
  await page.goto(`/classroom/${lessonId}`);
  return page;
}

/** The student through the guest link: a fresh context (cold cache) each time. */
export async function openStudent(
  browser: Browser,
  input: { link: string; name: string; context?: BrowserContextOptions },
): Promise<Page> {
  const page = await roomPage(browser, null, input.context);
  await installProbe(page);
  await page.goto(input.link);
  await page.getByLabel(new RegExp(ar.classroom.guest.name)).fill(input.name);
  await page.getByRole('button', { name: ar.classroom.guest.join }).click();
  return page;
}

const joinAnswer = z.object({ token: z.string(), role: z.string() });
const claims = z.object({ video: z.object({ canPublishData: z.boolean().optional() }) });

/** What the join answer granted: the role and whether its token may publish data. */
export interface Grant {
  role: string;
  canPublishData: boolean;
}

async function grantOf(response: Response): Promise<Grant> {
  const answer = joinAnswer.parse(await response.json());
  const body = answer.token.split('.')[1] ?? '';
  const jwt = claims.parse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')));
  return { role: answer.role, canPublishData: jwt.video.canPublishData ?? true };
}

const isJoin = (r: Response): boolean =>
  r.request().method() === 'POST' && /\/join(\/[\w.-]+)?(\?|$)/.test(r.url());

/** The guardian signs in on the family host and joins the running lesson from the card. */
export async function openGuardian(
  browser: Browser,
  family: { phone: string; first: { name: string } },
): Promise<{ page: Page; grant: Grant }> {
  const page = await roomPage(browser, null);
  await installProbe(page);
  await guardianSignIn(page, family.phone);
  const open = ar.portal.app.home.open.replace('{name}', family.first.name);
  const card = page.getByRole('article', { name: family.first.name });
  await card.getByRole('button', { name: open }).click();
  await page.getByRole('button', { name: ar.portal.join }).first().click();
  const [joined] = await Promise.all([
    page.waitForResponse(isJoin),
    page.getByRole('button', { name: ar.mobileRoom.preview.join, exact: true }).click(),
  ]);
  return { page, grant: await grantOf(joined) };
}

/** The teacher shares; every follower shows the same page, drawn. */
export async function shareMushaf(teacher: Page, followers: Page[]): Promise<number> {
  const ui = mushaf(teacher);
  await ui.share.click();
  await expect(ui.share).toHaveAttribute('aria-pressed', 'true');
  await expectStageReady(teacher);
  const pageNo = Number(await ui.stage.getAttribute('data-page'));
  for (const page of followers) await expectStageReady(page, pageNo);
  return pageNo;
}

/** Closes every page's own context. */
export async function closeAll(pages: Page[]): Promise<void> {
  await Promise.all(pages.map((p) => p.context().close()));
}
