import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  MARKED_LINE,
  lessonBookPages,
  markedBookPage,
} from '@ab/web-kit/portal/book-pages/book-pages.fixtures';
import { LessonBookPages } from '@ab/web-kit/portal/book-pages/LessonBookPages';
import { renderPortal } from '@ab/web-kit/portal/portal.render';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const P = t.bookPages;
const PATH = '/lessons/L1/book-pages';
const show = () => renderPortal(<LessonBookPages lessonId="L1" />);

afterEach(() => mockApi.reset());

describe('the lesson’s «الصفحات» (docs/78 Part 1 «Later view»)', () => {
  it('reads the lesson’s pages and lists each with its line, under «الصفحات»', async () => {
    const second = markedBookPage({ page: 15, url: 'https://files.example/books/15.jpg' });
    mockApi.answer('GET', PATH, lessonBookPages([markedBookPage(), second]));
    show();
    expect(screen.getByRole('status').textContent).toBe(P.loading);
    expect(await screen.findByText(MARKED_LINE)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: P.tab })).toBeTruthy();
    expect(screen.getByText(P.legend)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByText(P.marked)).toHaveLength(2);
    expect(mockApi.reads()).toEqual([expect.objectContaining({ method: 'GET', path: PATH })]);
  });

  it('a lesson without marked pages: no block at all', async () => {
    mockApi.answer('GET', PATH, lessonBookPages([]));
    const { container } = show();
    await vi.waitFor(() => expect(container.textContent).toBe(''));
    expect(screen.queryByRole('heading', { name: P.tab })).toBeNull();
  });

  it('a failed read: why, and a retry that reads again and shows the pages', async () => {
    mockApi.onRead(() => Promise.reject(new Error('network')));
    show();
    expect(await screen.findByText(P.failed)).toBeTruthy();
    const retry = screen.getByRole('button', { name: P.retry });
    expect(retry.className).toContain('min-h-11');
    mockApi.onRead(() => lessonBookPages());
    fireEvent.click(retry);
    expect(await screen.findByText(MARKED_LINE)).toBeTruthy();
    expect(screen.queryByText(P.failed)).toBeNull();
    expect(mockApi.reads()).toHaveLength(2);
  });
});
