import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { StudentLinkPage } from '@/features/teaching/classroom/student-link/StudentLinkPage';
import { GuestJoinPage } from './GuestJoinPage';

const warm = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/classroom/room/engine/room-engine', async (orig) => ({
  ...(await orig<object>()),
  warmRoomEngine: warm,
}));
vi.stubGlobal('fetch', () => new Promise(() => undefined));

beforeEach(() => warm.mockClear());

it.each([
  { page: 'the guest link', ui: <GuestJoinPage linkToken="tok-1" /> },
  { page: "the student's own link", ui: <StudentLinkPage token="tok-1" /> },
])('$page fetches the call SDK before anyone presses join', ({ ui }) => {
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  expect(warm).toHaveBeenCalledOnce();
});
