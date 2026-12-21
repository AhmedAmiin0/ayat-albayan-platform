import type { AcademyMeetingSwitches } from '@ab/schedule';
import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import type { Outbox } from '@/modules/messaging/inbox/send/outbox';
import type { TemplateRegistry } from '@/modules/messaging/whatsapp/templates/catalog/template.registry';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import {
  ADMIN,
  LESSON_ID,
  OPEN,
  queries,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { JoinLinkService } from '@/modules/teaching/classroom/join/join-link.service';

// Sending the join link refuses a lesson on Meet; a trial decides that by trial_lessons_platform.
const MEET = 'https://meet.google.com/abc-defg-hij';
const TRIAL_ON: AcademyMeetingSwitches = { trial_lessons_platform: true, meeting_link_auto: false };
const TRIAL_OFF: AcademyMeetingSwitches = {
  trial_lessons_platform: false,
  meeting_link_auto: true,
};

function send(row: { pkg: string; mode: string | null }, switches: AcademyMeetingSwitches) {
  const data = {
    meeting_link: MEET,
    rule: { package: row.pkg },
    teacher: { meeting_mode: row.mode },
  };
  const repo = new ClassroomRepo(
    fakeDb({ lessons: [{ data }] }).db,
    readerOf(ClassroomSettings, switches),
  );
  const { lesson, sendContext, insertLink, joinWindow } = queries();
  Object.assign(repo, { lesson, sendContext, insertLink, joinWindow });
  const outbox = {
    send: vi.fn().mockResolvedValue({ view: { status: 'queued' }, replayed: false }),
  };
  const templates = { approved: vi.fn().mockResolvedValue({ key: 'lesson_join_link' }) };
  const service = new JoinLinkService(
    repo,
    templates as unknown as TemplateRegistry,
    outbox as unknown as Outbox,
  );
  const input = { lessonId: LESSON_ID, body: { studentId: STUDENT_ID }, actorId: ADMIN.id };
  return service.send(input, OPEN);
}
const codeOf = async (p: Promise<unknown>) =>
  p.then(
    () => 'sent',
    (e: unknown) => (e instanceof HttpException ? [e.getStatus(), e.getResponse()] : e),
  );

describe('send-join-link of a trial lesson', () => {
  it('trial switch on, academy off, no teacher mode: sent (our classroom), no 409', async () => {
    expect(await codeOf(send({ pkg: 'trial', mode: null }, TRIAL_ON))).toBe('sent');
  });

  it('trial switch off, academy on: 409 lesson_on_meet', async () => {
    const got = await codeOf(send({ pkg: 'trial', mode: null }, TRIAL_OFF));
    expect(got).toMatchObject([409, { code: 'lesson_on_meet' }]);
  });

  it('a non-trial lesson follows meeting_link_auto, not the trial switch', async () => {
    const got = await codeOf(send({ pkg: 'p8', mode: null }, TRIAL_ON));
    expect(got).toMatchObject([409, { code: 'lesson_on_meet' }]);
    expect(await codeOf(send({ pkg: 'p8', mode: null }, TRIAL_OFF))).toBe('sent');
  });

  it("the teacher's explicit mode wins over both switches", async () => {
    const got = await codeOf(send({ pkg: 'trial', mode: 'static' }, TRIAL_ON));
    expect(got).toMatchObject([409, { code: 'lesson_on_meet' }]);
    expect(await codeOf(send({ pkg: 'trial', mode: 'platform' }, TRIAL_OFF))).toBe('sent');
  });
});
