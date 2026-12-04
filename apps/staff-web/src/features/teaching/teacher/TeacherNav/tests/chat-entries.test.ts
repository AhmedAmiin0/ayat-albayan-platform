import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { TEACHER_NAV_ITEMS } from '@/features/teaching/teacher/TeacherNav/TeacherNav';

const entry = (to: string) => TEACHER_NAV_ITEMS.find((item) => item.to === to);

describe('TeacherNav — the two chat entries (T-UX-R2-5)', () => {
  it('the WhatsApp chats and the family messages carry different icons', () => {
    expect(entry('/teacher/inbox')?.icon).not.toBe(entry('/teacher/messages')?.icon);
  });

  it('each name says which channel it is', () => {
    expect(entry('/teacher/inbox')?.label).toBe(t.teacherNav.chats);
    expect(t.teacherNav.chats).toBe('محادثات واتساب');
    expect(t.teacherNav.messages).toBe('رسائل الأسر');
  });

  it('every nav icon is used once, so no two entries look alike', () => {
    const icons = TEACHER_NAV_ITEMS.map((item) => item.icon);
    expect(new Set(icons).size).toBe(icons.length);
  });
});
