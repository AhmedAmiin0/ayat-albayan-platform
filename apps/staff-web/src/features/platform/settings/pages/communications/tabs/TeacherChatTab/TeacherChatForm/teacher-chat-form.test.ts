import type { TeacherChatView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { bodyOf, draftOf, isChanged, modeOptions, numberOptions } from './teacher-chat-form';

const ID = 'a0000000-0000-4000-8000-000000000001';
const VIEW: TeacherChatView = {
  mode: 'app',
  number_id: null,
  ref_ready: false,
  numbers: [{ id: ID, label: 'المبيعات', purpose: 'chat' }],
};

describe('teacher chat form helpers', () => {
  it('the usual number is "" in the draft and null in the body', () => {
    expect(draftOf(VIEW)).toEqual({ mode: 'app', numberId: '' });
    expect(bodyOf({ mode: 'whatsapp', numberId: '' })).toEqual({
      mode: 'whatsapp',
      number_id: null,
    });
    expect(bodyOf({ mode: 'app', numberId: ID })).toEqual({ mode: 'app', number_id: ID });
  });

  it('a change in mode or number counts; the saved state does not', () => {
    expect(isChanged(VIEW, draftOf(VIEW))).toBe(false);
    expect(isChanged(VIEW, { mode: 'whatsapp', numberId: '' })).toBe(true);
    expect(isChanged(VIEW, { mode: 'app', numberId: ID })).toBe(true);
  });

  it('WhatsApp is disabled until the ref secret is ready; the usual number comes first', () => {
    expect(modeOptions(VIEW).map((o) => o.disabled)).toEqual([false, true]);
    expect(modeOptions({ ...VIEW, ref_ready: true }).every((o) => !o.disabled)).toBe(true);
    expect(numberOptions(VIEW)).toEqual([
      { value: '', label: t.teacherChatAdmin.usualNumber },
      { value: ID, label: 'المبيعات' },
    ]);
  });
});
