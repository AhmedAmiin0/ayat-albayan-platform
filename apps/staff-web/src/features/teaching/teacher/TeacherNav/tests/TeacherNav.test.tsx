import type { Permission } from '@ab/catalog';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { teacherPagesWrapper } from '@/lib/settings/teacher-pages-testing';
import { TeacherNav } from '@/features/teaching/teacher/TeacherNav/TeacherNav';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('@/features/reporting/dashboard/link-mock')).Link }));

const links = () =>
  within(screen.getByRole('navigation', { name: t.teacherNav.label }))
    .getAllByRole('link')
    .map((a) => [a.textContent, a.getAttribute('href')]);

describe('TeacherNav — the teacher top bar (R-TCH-03)', () => {
  it('only my pages, in order: today, my schedule, availability, students, student messages, «أرباحي», «كشوف الشهر», feedback', () => {
    render(<TeacherNav />, { wrapper: teacherPagesWrapper(true) });
    expect(links()).toEqual([
      [t.teacherNav.today, '/teacher'],
      [t.teacherNav.calendar, '/teacher/calendar'],
      [t.availability.title, '/teacher/availability'],
      [t.teacherNav.students, '/teacher/students'],
      [t.teacherNav.messages, '/teacher/messages'],
      [t.teacherNav.payouts, '/teacher/earnings'],
      [t.teacherNav.statements, '/teacher/payouts'],
      [t.teacherNav.feedback, '/teacher/feedback'],
    ]);
  });

  it('the academy switches off (the default): the switched pages are hidden, the app chat stays', () => {
    render(<TeacherNav />, { wrapper: teacherPagesWrapper(false) });
    expect(links()).toEqual([
      [t.teacherNav.today, '/teacher'],
      [t.teacherNav.calendar, '/teacher/calendar'],
      [t.availability.title, '/teacher/availability'],
      [t.teacherNav.students, '/teacher/students'],
      [t.teacherNav.messages, '/teacher/messages'],
    ]);
  });

  it('the whatsapp chat mode shows «المحادثات» instead of the app chat', () => {
    const wrapper = teacherPagesWrapper(false, { teacher_student_chat_mode: 'whatsapp' });
    render(<TeacherNav />, { wrapper });
    expect(links().map(([, href]) => href)).toContain('/teacher/inbox');
    expect(links().map(([, href]) => href)).not.toContain('/teacher/messages');
  });

  it('one switch on shows only that page', () => {
    const wrapper = teacherPagesWrapper(false, { teacher_feedback_enabled: true });
    render(<TeacherNav />, { wrapper });
    expect(links().map(([, href]) => href)).toContain('/teacher/feedback');
    expect(links().map(([, href]) => href)).not.toContain('/teacher/earnings');
  });

  it('«المحادثات» needs both the whatsapp chat mode and inbox.read', () => {
    const noInbox = (p: Permission) => p !== 'inbox.read';
    const wrapper = teacherPagesWrapper(true, { teacher_student_chat_mode: 'whatsapp' });
    render(<TeacherNav can={noInbox} />, { wrapper });
    expect(links().map(([, href]) => href)).not.toContain('/teacher/inbox');
  });
});
