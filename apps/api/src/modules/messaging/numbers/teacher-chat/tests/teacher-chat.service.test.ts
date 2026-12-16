import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { TeacherChatModeStore } from '@/modules/messaging/numbers/teacher-chat/teacher-chat.settings';
import { TeacherChatService } from '@/modules/messaging/numbers/teacher-chat/teacher-chat.service';
import type { TeacherChatRepo } from '@/modules/messaging/numbers/teacher-chat/teacher-chat.repo';

// docs/71 Part 2: PUT /admin/teacher-chat writes the mode, the number and the two old page
// switches in one settings write; GET shows them with the enabled numbers.
const ID = 'a0000000-0000-4000-8000-0000000000aa';
const ACTOR = 'p0000000-0000-4000-8000-000000000001';
const CHAT = { id: ID, label: 'الرقم الرئيسي', purpose: 'chat' as const };

function setup(opts: { secret?: string | null; number?: object | null; saved?: object } = {}) {
  const settings = fakeSettings({ teacher_chat_number_id: '', ...opts.saved });
  const number = opts.number === undefined ? { ...CHAT, enabled: true } : opts.number;
  const repo = { enabled: vi.fn(async () => [CHAT]), number: vi.fn(async () => number) };
  const audit = { record: vi.fn(async () => undefined) };
  const refs = new ThreadRefs(opts.secret === undefined ? 's'.repeat(32) : opts.secret);
  const svc = new TeacherChatService(
    new TeacherChatModeStore(settings),
    repo as unknown as TeacherChatRepo,
    refs,
    audit as unknown as AuditService,
  );
  return { svc, settings, repo, audit };
}

const refusal = async (p: Promise<unknown>) => {
  const e = await p.catch((x: unknown) => x);
  return e instanceof HttpException
    ? [e.getStatus(), (e.getResponse() as { code?: string }).code]
    : e;
};

describe('TeacherChatService.view', () => {
  it("the mode, '' as null, whether refs can be made, and the enabled numbers", async () => {
    expect(await setup().svc.view()).toEqual({
      mode: 'app',
      number_id: null,
      ref_ready: true,
      numbers: [CHAT],
    });
    const saved = { teacher_student_chat_mode: 'whatsapp' as const, teacher_chat_number_id: ID };
    expect(await setup({ secret: null, saved }).svc.view()).toMatchObject({
      mode: 'whatsapp',
      number_id: ID,
      ref_ready: false,
    });
  });
});

describe('TeacherChatService.save', () => {
  it('whatsapp + a number: one write with both page switches, audited, the fresh view back', async () => {
    const { svc, settings, audit } = setup();
    const view = await svc.save({ mode: 'whatsapp', number_id: ID }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith(
      {
        teacher_student_chat_mode: 'whatsapp',
        teacher_chat_number_id: ID,
        teacher_chats_enabled: true,
        teacher_student_messages_enabled: false,
      },
      ACTOR,
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: ACTOR,
        entity: 'settings',
        action: 'teacher_chat',
        before: { mode: 'app', number_id: null },
        after: { mode: 'whatsapp', number_id: ID },
      }),
    );
    expect(view.numbers).toEqual([CHAT]);
  });

  it("app with no number: '' stored, chats off and messages on; no number read", async () => {
    const { svc, settings, repo } = setup({ secret: null });
    await svc.save({ mode: 'app', number_id: null }, ACTOR);
    expect(settings.write).toHaveBeenCalledWith(
      expect.objectContaining({
        teacher_student_chat_mode: 'app',
        teacher_chat_number_id: '',
        teacher_chats_enabled: false,
        teacher_student_messages_enabled: true,
      }),
      ACTOR,
    );
    expect(repo.number).not.toHaveBeenCalled();
  });

  it('409 thread_ref_secret_missing for whatsapp without the secret; nothing written', async () => {
    const { svc, settings } = setup({ secret: null });
    expect(await refusal(svc.save({ mode: 'whatsapp', number_id: null }, ACTOR))).toEqual([
      409,
      'thread_ref_secret_missing',
    ]);
    expect(settings.write).not.toHaveBeenCalled();
  });

  it.each([
    ['gone', null, 'number_not_found'],
    ['the calls number', { ...CHAT, purpose: 'calls', enabled: true }, 'number_not_found'],
    ['disabled', { ...CHAT, enabled: false }, 'number_disabled'],
  ])('409 for a number that is %s; nothing written', async (_n, number, code) => {
    const { svc, settings } = setup({ number });
    expect(await refusal(svc.save({ mode: 'app', number_id: ID }, ACTOR))).toEqual([409, code]);
    expect(settings.write).not.toHaveBeenCalled();
  });
});
