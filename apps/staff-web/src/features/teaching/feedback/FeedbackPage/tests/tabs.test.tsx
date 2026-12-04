import { counted } from '@ab/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { SUMMARY } from '@/features/teaching/feedback/feedback-fixture';
import {
  FeedbackPage,
  feedbackTabSearch,
  type FeedbackTab,
} from '@/features/teaching/feedback/FeedbackPage';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const READS: [string, unknown][] = [
  ['/feedback/summary', SUMMARY],
  ['/feedback?', { items: [], total: 0, page: 1, pageSize: 20 }],
];

function open(tab: FeedbackTab) {
  mockApi.onRead(async ({ path }) => READS.find(([p]) => path.startsWith(p))?.[1] ?? []);
  const onSearch = vi.fn();
  const onTab = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FeedbackPage search={{}} onSearch={onSearch} tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return { onSearch, onTab };
}

describe('FeedbackPage: responses and per-teacher averages in two tabs', () => {
  afterEach(() => {
    cleanup();
    mockApi.reset('read');
  });

  it('switching tabs goes to the route', async () => {
    const { onTab } = open('responses');
    fireEvent.click(await screen.findByRole('tab', { name: t.feedback.tabs.teachers }));
    expect(onTab).toHaveBeenCalledWith('teachers');
  });

  it('the responses tab shows the table and no averages', async () => {
    open('responses');
    expect(await screen.findByText(t.feedback.empty)).toBeTruthy();
    expect(screen.queryByRole('list', { name: t.feedback.averages })).toBeNull();
  });

  it('the teachers tab draws one bar per teacher on 0 to 5, with count and recommend %', async () => {
    open('teachers');
    const list = await screen.findByRole('list', { name: t.feedback.averages });
    const row = within(list).getByRole('listitem');
    expect(row.textContent).toContain('أبرار');
    expect(row.textContent).toContain('4.5 / 5');
    expect(row.textContent).toContain(counted(t.feedback.total, 2));
    expect(row.textContent).toContain('50%');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('a teacher name opens the responses filtered by that teacher', async () => {
    const { onSearch } = open('teachers');
    fireEvent.click(await screen.findByRole('button', { name: 'أبرار' }));
    expect(onSearch).toHaveBeenCalledWith({
      f_teacher: 't-abrar',
      page: undefined,
      tab: undefined,
    });
  });

  it('?tab= drops an unknown value', () => {
    expect(feedbackTabSearch.parse({ tab: 'x' })).toEqual({ tab: undefined });
    expect(feedbackTabSearch.parse({ tab: 'teachers' })).toEqual({ tab: 'teachers' });
  });
});
