import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { teacherChatErrorText } from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab/teacher-chat-error';

describe('teacherChatErrorText', () => {
  it.each(['thread_ref_secret_missing', 'number_not_found', 'number_disabled'] as const)(
    'a 409 %s reads its own sentence',
    (code) => {
      const text = teacherChatErrorText(new ApiError(409, { code }));
      expect(text).toBe(t.teacherChatAdmin.errors[code]);
    },
  );

  it('any other failure reads the generic sentence', () => {
    const generic = t.teacherChatAdmin.errors.generic;
    expect(teacherChatErrorText(new ApiError(500, { code: 'boom' }))).toBe(generic);
    expect(teacherChatErrorText(new Error('offline'))).toBe(generic);
  });
});
