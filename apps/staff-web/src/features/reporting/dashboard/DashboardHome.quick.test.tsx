import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { QuickActions } from './work/QuickActions';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({ Link: (await import('./link-mock')).Link }));

afterEach(() => mockApi.reset('read'));

describe('QuickActions', () => {
  it('new meeting, add a student (the dialog opens here) and book a lesson', () => {
    mockApi.onRead(() => []);
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <QuickActions />
      </QueryClientProvider>,
    );
    const group = screen.getByRole('group', { name: t.dashboard.home.quick });
    expect(within(group).getByText(t.meetings.new)).toBeTruthy();
    expect(
      within(group).getByRole('link', { name: t.dashboard.home.book }).getAttribute('href'),
    ).toBe('/admin/book');
    fireEvent.click(within(group).getByRole('button', { name: t.dashboard.home.addStudent }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
