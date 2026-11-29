import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentJoinLink } from './StudentJoinLink';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentJoinLink studentId="00000000-0000-4000-8000-0000000000b1" />
    </QueryClientProvider>,
  );

describe('StudentJoinLink «رابط دخول الطالب»', () => {
  const writeText = vi.fn();
  beforeEach(() => {
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    cleanup();
    apiSend.mockReset();
    writeText.mockReset();
  });

  it('creates the link, copies it and shows it', async () => {
    apiSend.mockResolvedValue({ url: 'https://app.example.test/s/abc' });
    show();
    fireEvent.click(screen.getByRole('button', { name: t.studentLink.create }));
    expect(await screen.findByText(t.studentLink.copied)).toBeTruthy();
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/students/00000000-0000-4000-8000-0000000000b1/join-link',
      undefined,
    );
    expect(writeText).toHaveBeenCalledWith('https://app.example.test/s/abc');
    expect(screen.getByLabelText<HTMLInputElement>(t.studentLink.shown).value).toBe(
      'https://app.example.test/s/abc',
    );
  });

  it('still shows the URL when the clipboard is blocked, and says so on a failure', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    apiSend.mockResolvedValueOnce({ url: 'https://app.example.test/s/xyz' });
    show();
    fireEvent.click(screen.getByRole('button', { name: t.studentLink.create }));
    expect(await screen.findByDisplayValue('https://app.example.test/s/xyz')).toBeTruthy();
    apiSend.mockRejectedValueOnce(new Error('boom'));
    fireEvent.click(screen.getByRole('button', { name: t.studentLink.create }));
    expect(await screen.findByText(t.studentLink.error)).toBeTruthy();
  });
});
