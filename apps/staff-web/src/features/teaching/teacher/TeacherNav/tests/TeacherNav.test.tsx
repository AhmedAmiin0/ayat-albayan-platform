import type { Permission } from '@ab/catalog';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { teacherPagesWrapper } from '@/lib/settings/teacher-pages-testing';
import { TeacherNav } from '@/features/teaching/teacher/TeacherNav/TeacherNav';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useRouterState: () => '/teacher',
}));

const WHATSAPP = { teacher_student_chat_mode: 'whatsapp' } as const;

const links = () =>
  within(screen.getByRole('navigation', { name: t.teacherNav.label }))
    .getAllByRole('link')
    .map((a) => [a.textContent, a.getAttribute('href')]);

describe('TeacherNav — the teacher top bar (R-TCH-03)', () => {
  it('WhatsApp mode: today, schedule, availability, chats, students, «أرباحي», statements, feedback', () => {
    render(<TeacherNav />, { wrapper: teacherPagesWrapper(true, WHATSAPP) });
    expect(links()).toEqual([
      [t.teacherNav.today, '/teacher'],
      [t.teacherNav.calendar, '/teacher/calendar'],
      [t.availability.title, '/teacher/availability'],
      [t.teacherNav.chats, '/teacher/inbox'],
      [t.teacherNav.students, '/teacher/students'],
      [t.teacherNav.payouts, '/teacher/earnings'],
      [t.teacherNav.statements, '/teacher/payouts'],
      [t.teacherNav.feedback, '/teacher/feedback'],
    ]);
  });

  it('app mode (the default): the in-app messages tab shows, the WhatsApp chats tab does not', () => {
    render(<TeacherNav />, { wrapper: teacherPagesWrapper(true) });
    const hrefs = links().map(([, href]) => href);
    expect(hrefs).toContain('/teacher/messages');
    expect(hrefs).not.toContain('/teacher/inbox');
  });

  it('the old chat switches no longer decide the tabs: the mode does', () => {
    const wrapper = teacherPagesWrapper(false, { teacher_chats_enabled: true });
    render(<TeacherNav />, { wrapper });
    expect(links()).toEqual([
      [t.teacherNav.today, '/teacher'],
      [t.teacherNav.calendar, '/teacher/calendar'],
      [t.availability.title, '/teacher/availability'],
      [t.teacherNav.students, '/teacher/students'],
      [t.teacherNav.messages, '/teacher/messages'],
    ]);
  });

  it('one switch on shows only that page', () => {
    const wrapper = teacherPagesWrapper(false, { teacher_feedback_enabled: true });
    render(<TeacherNav />, { wrapper });
    expect(links().map(([, href]) => href)).toContain('/teacher/feedback');
    expect(links().map(([, href]) => href)).not.toContain('/teacher/earnings');
  });

  it('«المحادثات» needs both WhatsApp mode and inbox.read', () => {
    const noInbox = (p: Permission) => p !== 'inbox.read';
    render(<TeacherNav can={noInbox} />, { wrapper: teacherPagesWrapper(true, WHATSAPP) });
    expect(links().map(([, href]) => href)).not.toContain('/teacher/inbox');
    expect(links().map(([, href]) => href)).toContain('/teacher/students');
  });
});
