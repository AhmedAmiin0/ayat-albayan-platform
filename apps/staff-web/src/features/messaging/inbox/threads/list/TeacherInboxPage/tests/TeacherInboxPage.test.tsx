import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InboxPageProps } from '@/features/messaging/inbox/threads/list/InboxPage';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { TeacherInboxPage } from '@/features/messaging/inbox/threads/list/TeacherInboxPage';

const navigate = vi.hoisted(() => vi.fn());
const gate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => navigate,
}));
vi.mock('@/features/teaching/teacher', () => ({
  TeacherPageGate: ({ page, children }: { page: string; children: React.ReactNode }) => {
    gate(page);
    return children;
  },
}));
vi.mock('@/features/messaging/inbox/threads/list/InboxPage', () => ({
  InboxPage: ({ search, onSearch }: InboxPageProps) => (
    <div>
      <p>{`${useInboxMode()} ${search.phone ?? 'list'} ${search.page}`}</p>
      <button type="button" onClick={() => onSearch({ page: 1, phone: OTHER })}>
        open
      </button>
      <button type="button" onClick={() => onSearch({ page: 3 }, { replace: true })}>
        close
      </button>
    </div>
  ),
}));

const REF = `t_${'c'.repeat(43)}`;
const OTHER = `t_${'d'.repeat(43)}`;

afterEach(() => {
  navigate.mockReset();
  gate.mockReset();
});

describe('TeacherInboxPage: the teacher WhatsApp chats behind the mode (docs/71 Part 2)', () => {
  it('/teacher/chats/<ref> opens that chat in teacher mode, behind the «chats» gate', () => {
    render(<TeacherInboxPage search={{ page: 2 }} chatRef={REF} />);
    expect(screen.getByText(`teacher ${REF} 2`)).toBeTruthy();
    expect(gate).toHaveBeenCalledWith('chats');
  });

  it('/teacher/inbox is the list: no chat open', () => {
    render(<TeacherInboxPage search={{ page: 1 }} />);
    expect(screen.getByText('teacher list 1')).toBeTruthy();
  });

  it('a path that is not a thread ref (a phone typed in) opens the list', () => {
    render(<TeacherInboxPage search={{ page: 1 }} chatRef="+966501234567" />);
    expect(screen.getByText('teacher list 1')).toBeTruthy();
  });

  it('opening another chat goes to its path; closing returns to the list', () => {
    render(<TeacherInboxPage search={{ page: 1 }} chatRef={REF} />);
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(navigate).toHaveBeenLastCalledWith({
      to: '/teacher/chats/$ref',
      params: { ref: OTHER },
      search: { page: 1 },
    });
    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(navigate).toHaveBeenLastCalledWith({
      to: '/teacher/inbox',
      search: { page: 3 },
      replace: true,
    });
  });
});
