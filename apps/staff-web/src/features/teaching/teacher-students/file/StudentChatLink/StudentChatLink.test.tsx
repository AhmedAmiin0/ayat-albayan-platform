import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentChatLink } from '@/features/teaching/teacher-students/file/StudentChatLink';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => navigate,
}));

it('opens her chat with this student on the messages page', () => {
  render(<StudentChatLink studentId="s1" />);
  expect(screen.getByRole('region', { name: t.teacherLessonPanel.chat.title })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: t.teacherLessonPanel.chat.open }));
  expect(navigate).toHaveBeenCalledWith({ to: '/teacher/messages', search: { student: 's1' } });
});
