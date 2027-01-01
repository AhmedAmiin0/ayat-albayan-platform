import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { resetAbrar, seedFamily, withSql } from '../../support/core/schedule';
import { stubInboundAnswerable } from '../../support/messaging/wa-lines';
import { stubReset } from '../../support/core/wa-stub';
import { openNav } from '../../support/core/nav';

// docs/71 Part 2: the chat mode decides the teacher's tab; a teacher never sees a family number.

const MODE = 'teacher_student_chat_mode';
/** Someone else's number, as a family types it into a message. */
const TYPED = '055 999 9999';
const openThread = (name: string) => ar.inbox.openThread.replace('{name}', name);

/** My active student's family; returns the guardian's E.164 phone. */
async function myFamily(tag: string, teacherId: string): Promise<string> {
  const family = await seedFamily(`أم لينة ${tag}`, [`لينة ${tag}`]);
  const [student] = family.studentIds;
  if (!student) throw new Error('student not written');
  return withSql(async (sql) => {
    await sql`update public.students set teacher_id = ${teacherId}, status = 'active' where id = ${student}`;
    const [g] = await sql<{ phone_e164: string }[]>`
      select phone_e164 from public.guardians where id = ${family.guardianId}`;
    if (!g) throw new Error('guardian missing');
    return g.phone_e164;
  });
}

test.describe('teacher chat modes (docs/71 Part 2)', () => {
  test.afterEach(() => setSetting(MODE, 'whatsapp'));

  test('WhatsApp mode: the family chat opens by its ref, no number anywhere, and I reply', async ({
    asRole,
  }) => {
    test.setTimeout(120_000);
    await stubReset();
    await setSetting(MODE, 'whatsapp');
    const tag = String(Date.now()).slice(-4);
    const phone = await myFamily(tag, await resetAbrar());
    const name = `أم لينة ${tag}`;
    const greeting = `السلام عليكم، رقم خالتها ${TYPED} مساءً`;
    expect(
      (await stubInboundAnswerable({ from: phone.slice(1), name, text: greeting })).status,
    ).toBe(200);

    const teacher = await asRole('teacher');
    await teacher.goto('/teacher/inbox');
    await teacher.getByRole('link', { name: openThread(name) }).click({ timeout: 30_000 });
    await expect(teacher).toHaveURL(/\/teacher\/chats\/t_[A-Za-z0-9_-]{43}/);
    const log = teacher.getByRole('log', { name: ar.messages.log });
    await expect(log).toContainText('السلام عليكم، رقم خالتها ••• مساءً');

    const page = await teacher.content();
    expect(page).not.toContain(phone);
    expect(page).not.toContain(phone.slice(1));
    expect(page).not.toContain(TYPED);
    expect(teacher.url()).not.toContain(phone.slice(1));

    const reply = `أهلًا وسهلًا ${tag}`;
    await teacher.getByRole('textbox', { name: ar.inbox.composer.messageLabel }).fill(reply);
    await teacher.getByRole('button', { name: ar.crm.inbox.composer.send, exact: true }).click();
    await expect(log).toContainText(reply);
    expect(await teacher.content()).not.toContain(phone.slice(1));
  });

  test('app mode: «رسائل الأسر» shows and the WhatsApp chats tab and page are gone', async ({
    asRole,
  }) => {
    await setSetting(MODE, 'app');
    const teacher = await asRole('teacher');
    await teacher.goto('/teacher');
    const nav =
      test.info().project.name === 'desktop'
        ? teacher.getByRole('navigation', { name: ar.teacherNav.label })
        : await openNav(teacher);
    await expect(nav.getByRole('link', { name: ar.teacherNav.messages })).toBeVisible();
    await expect(nav.getByRole('link', { name: ar.teacherNav.chats })).toHaveCount(0);
    await teacher.goto('/teacher/inbox');
    await expect(teacher).toHaveURL(/\/teacher\/?$/);
  });
});
