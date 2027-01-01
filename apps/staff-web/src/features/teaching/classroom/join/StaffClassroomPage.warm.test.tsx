import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StaffClassroomPage } from './StaffClassroomPage';

const warm = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/classroom/room/engine/room-engine', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: warm,
}));

it('fetches the call SDK while the token is still on its way', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StaffClassroomPage lessonId="l-9" join={() => new Promise(() => undefined)} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('status').textContent).toBe(t.classroom.joining);
  expect(warm).toHaveBeenCalledOnce();
});
