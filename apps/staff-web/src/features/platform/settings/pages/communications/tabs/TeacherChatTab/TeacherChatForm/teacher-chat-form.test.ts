import type { TeacherChatView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  bodyOf,
  draftOf,
  isChanged,
  isStale,
  modeOptions,
  numberOptions,
  sameDraft,
} from './teacher-chat-form';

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
      { value: ID, label: `المبيعات · ${t.numbers.purpose.chat}` },
    ]);
  });

  it('a saved number that is off or gone starts the draft at the usual one, as a change', () => {
    const stale = { ...VIEW, number_id: 'b0000000-0000-4000-8000-000000000002' };
    expect(isStale(stale)).toBe(true);
    expect(isStale(VIEW)).toBe(false);
    expect(isStale({ ...VIEW, number_id: ID })).toBe(false);
    expect(draftOf(stale)).toEqual({ mode: 'app', numberId: '' });
    expect(isChanged(stale, draftOf(stale))).toBe(true);
    expect(bodyOf(draftOf(stale)).number_id).toBeNull();
  });

  it('two drafts are the same only when mode and number match', () => {
    expect(sameDraft({ mode: 'app', numberId: '' }, { mode: 'app', numberId: '' })).toBe(true);
    expect(sameDraft({ mode: 'app', numberId: '' }, { mode: 'whatsapp', numberId: '' })).toBe(
      false,
    );
    expect(sameDraft({ mode: 'app', numberId: '' }, { mode: 'app', numberId: ID })).toBe(false);
  });
});
