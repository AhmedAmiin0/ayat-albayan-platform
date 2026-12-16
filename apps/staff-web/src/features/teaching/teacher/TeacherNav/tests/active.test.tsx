import {
  createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { teacherPagesWrapper } from '@/lib/settings/teacher-pages-testing';
import { TeacherNav } from '@/features/teaching/teacher/TeacherNav/TeacherNav';

/** The nav under a real router at `url` (an old link may still carry ?tab=, docs/48). */
function showAt(url: string) {
  const root = createRootRoute({ component: () => <><TeacherNav /><Outlet /></> });
  const paths = ['/teacher', '/teacher/students', '/teacher/inbox', '/teacher/chats/$ref'];
  const pages = paths.map((path) =>
    createRoute({ getParentRoute: () => root, path, component: () => null }),
  );
  const history = createMemoryHistory({ initialEntries: [url] });
  const router = createRouter({ routeTree: root.addChildren(pages), history });
  const wrapper = teacherPagesWrapper(true, { teacher_student_chat_mode: 'whatsapp' });
  render(<RouterProvider router={router} />, { wrapper });
}

describe('TeacherNav «اليوم» stays current whatever the search', () => {
  it('on /teacher?tab=week «اليوم» is the current page', async () => {
    showAt('/teacher?tab=week');
    const today = await screen.findByRole('link', { name: t.teacherNav.today });
    expect(today.getAttribute('aria-current')).toBe('page');
  });

  it('on another page «اليوم» is not current (still exact)', async () => {
    showAt('/teacher/students');
    const students = await screen.findByRole('link', { name: t.teacherNav.students });
    expect(students.getAttribute('aria-current')).toBe('page');
    const today = screen.getByRole('link', { name: t.teacherNav.today });
    expect(today.getAttribute('aria-current')).toBeNull();
  });

  it('«المحادثات» stays current inside one chat (/teacher/chats/<ref>)', async () => {
    showAt(`/teacher/chats/t_${'c'.repeat(43)}?page=1`);
    const chats = await screen.findByRole('link', { name: t.teacherNav.chats });
    expect(chats.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: t.teacherNav.today }).getAttribute('aria-current')).toBeNull();
  });

  it('«المحادثات» is current on the list too, and not on another page', async () => {
    showAt('/teacher/inbox');
    const chats = await screen.findByRole('link', { name: t.teacherNav.chats });
    expect(chats.getAttribute('aria-current')).toBe('page');
  });
});
