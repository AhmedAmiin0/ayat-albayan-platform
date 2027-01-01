import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { CopyLinkButton } from './CopyLinkButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const show = (status = 'confirmed') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CopyLinkButton lesson={{ id: 'l-1', status: status as 'confirmed' }} />
    </QueryClientProvider>,
  );

describe('CopyLinkButton («انسخ رابط الطالب»)', () => {
  const writeText = vi.fn();
  beforeEach(() => {
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    mockApi.reset('write');
    writeText.mockReset();
  });

  it('asks for a fresh link, copies it and shows it', async () => {
    mockApi.onWrite(() => ({
      url: 'https://app.example.test/join/abc',
      expires_at: '2026-10-05T19:00:00Z',
    }));
    show();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.copyLink }));
    expect(await screen.findByText(t.classroom.copied)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/lessons/l-1/join-link/url',
      body: undefined,
    });
    expect(writeText).toHaveBeenCalledWith('https://app.example.test/join/abc');
    expect(screen.getByLabelText<HTMLInputElement>(t.classroom.linkShown).value).toBe(
      'https://app.example.test/join/abc',
    );
  });

  it('a blocked clipboard never says copied: it asks to copy the shown link, focused', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    mockApi.onWrite(() => ({ url: 'https://app.example.test/join/xyz', expires_at: 'x' }));
    show();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.copyLink }));
    const field = await screen.findByDisplayValue('https://app.example.test/join/xyz');
    expect(screen.getByText(t.classroom.copyByHand)).toBeTruthy();
    expect(screen.queryByText(t.classroom.copied)).toBeNull();
    expect(document.activeElement).toBe(field);
  });

  it('shows the error when the API refuses', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('x')));
    show();
    fireEvent.click(screen.getByRole('button', { name: t.classroom.copyLink }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('is not offered for a cancelled lesson', () => {
    show('cancelled_by_admin');
    expect(screen.queryByRole('button', { name: t.classroom.copyLink })).toBeNull();
  });
});
