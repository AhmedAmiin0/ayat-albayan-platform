import { describe, expect, it, vi } from 'vitest';
import { HttpException } from '@nestjs/common';
import { z } from 'zod';
import { normaliseTemplateParam } from '@ab/shared';
import { toTemplateView } from '@/modules/messaging/whatsapp/templates/catalog/template.mapper';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import {
  assertSendable,
  assertSendableParams,
} from '@/modules/messaging/inbox/send/template-params';

// The API checks Meta's parameter rules
// (132018) again, whatever the client did. Pure: no WhatsApp, no database.

const ACADEMY = toTemplateView(
  templateRow({
    key: 'academy_message',
    meta_name: 'academy_message',
    line: 'chat',
    body_ar: 'السلام عليكم\nرسالة من الأكاديمية:\n\n{{1}}\n\nيسعدنا ردّكم.',
    params: ['var_1'],
    buttons: [],
    status: 'approved',
  }),
);

const codeOf = z.object({ code: z.string() });
const refusalOf = (e: unknown): [number, string] | null =>
  e instanceof HttpException ? [e.getStatus(), codeOf.parse(e.getResponse()).code] : null;

const refusal = (params: Record<string, string>): [number, string] | null => {
  try {
    assertSendableParams(ACADEMY, params);
    return null;
  } catch (e) {
    const x = e as { getStatus(): number; getResponse(): { code: string } };
    return [x.getStatus(), x.getResponse().code];
  }
};

describe('assertSendableParams (H4 + Meta 132018)', () => {
  it('400 missing_params when {{1}} is empty', () => {
    expect(refusal({})).toEqual([400, 'missing_params']);
  });

  it.each(['سطر\nسطر', 'أ\tب', 'أ     ب'])('400 param_not_normalised for %j', (text) => {
    expect(refusal({ '1': text })).toEqual([400, 'param_not_normalised']);
  });

  it('400 body_too_long when the filled body passes 1024 characters', () => {
    expect(refusal({ '1': 'ب'.repeat(1000) })).toEqual([400, 'body_too_long']);
  });

  it('takes the normalised text that fits', () => {
    expect(refusal({ '1': normaliseTemplateParam('السلام عليكم\nنذكّركم بموعد الحلقة') })).toBeNull();
  });
});

const MEET = toTemplateView(
  templateRow({
    key: 'lesson_reminder_meet',
    meta_name: 'lesson_reminder_meet',
    body_ar: 'تذكير بحلقة {{1}}',
    params: ['student_name'],
    buttons: [{ type: 'url', text: 'ادخل الحلقة', url: 'https://meet.google.com/{{1}}' }],
    status: 'approved',
  }),
);

const sendRefusal = async (
  template: typeof MEET,
  input: { params: Record<string, string>; lessonId?: string },
  platform: boolean,
) => {
  const modes = { lessonOnPlatform: vi.fn(async () => platform) };
  const out = await assertSendable(template, input, modes).then(() => null, refusalOf);
  return { out, reads: modes.lessonOnPlatform.mock.calls };
};

describe('assertSendable: no meeting button on a lesson held in our classroom', () => {
  it('400 meet_on_platform_lesson, a typed code or none, before missing_params', async () => {
    const code = { params: { '1': 'سهيلة', button: 'abc-defg-hij' }, lessonId: 'l1' };
    const typed = await sendRefusal(MEET, code, true);
    expect(typed).toEqual({ out: [400, 'meet_on_platform_lesson'], reads: [['l1']] });
    const empty = await sendRefusal(MEET, { params: { '1': 'سهيلة' }, lessonId: 'l1' }, true);
    expect(empty.out).toEqual([400, 'meet_on_platform_lesson']);
  });

  it('a lesson held elsewhere keeps the button: required, then sent as typed', async () => {
    const code = { params: { '1': 'سهيلة', button: 'abc' }, lessonId: 'l1' };
    const typed = await sendRefusal(MEET, code, false);
    expect(typed.out).toBeNull();
    const empty = await sendRefusal(MEET, { params: { '1': 'سهيلة' }, lessonId: 'l1' }, false);
    expect(empty.out).toEqual([400, 'missing_params']);
  });

  it('no lesson picked, or a template with no meeting button: no lesson read', async () => {
    const none = await sendRefusal(MEET, { params: { '1': 'سهيلة', button: 'abc' } }, true);
    expect(none).toEqual({ out: null, reads: [] });
    const plain = await sendRefusal(ACADEMY, { params: { '1': 'سلام' }, lessonId: 'l1' }, true);
    expect(plain).toEqual({ out: null, reads: [] });
  });
});
