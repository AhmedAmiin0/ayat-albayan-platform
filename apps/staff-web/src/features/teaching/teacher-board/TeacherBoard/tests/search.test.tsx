import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FILTER_DEBOUNCE_MS } from '@/components/data-table/ColumnFilterText';
import { t } from '@ab/web-kit';
import { FACTS, renderBoard } from '@/features/teaching/teacher-board/board-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useNavigate: () => vi.fn(),
}));

const names = () => screen.queryAllByRole('link').map((a) => a.textContent);

async function search(q: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: t.teacherBoard.searchLabel }), {
    target: { value: q },
  });
  await act(() => vi.advanceTimersByTimeAsync(FILTER_DEBOUNCE_MS));
}

describe('TeacherBoard search (docs/48)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApi.reset('read');
    mockApi.onRead(byPath(FACTS));
  });
  afterEach(() => vi.useRealTimers());

  it('narrows by name, by code in any case, and by the facts line', async () => {
    renderBoard();
    await screen.findByText(/جزء عمّ/);
    await search('هند');
    expect(names()).toEqual(['هند']);
    await search('ab-s-2');
    expect(names()).toEqual(['جود']);
    await search('جزء');
    expect(names()).toEqual(['سهيلة']);
  });

  it('a miss says so; «امسح البحث» empties the box and brings every row back', async () => {
    renderBoard();
    await search('زينب');
    expect(screen.getByText(t.teacherBoard.noMatch)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.teacherBoard.clearSearch }));
    expect(names()).toHaveLength(4);
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('');
  });

  it('a search runs over all her students whatever the segment; empty, the segment is back', async () => {
    renderBoard();
    const kinds = screen.getByRole('group', { name: t.teacherBoard.kinds });
    fireEvent.click(within(kinds).getByRole('button', { name: new RegExp(t.studentLists.trial) }));
    expect(names()).toEqual(['جود']);
    await search('هند');
    expect(names()).toEqual(['هند']);
    expect(screen.queryByText(t.teacherBoard.noMatch)).toBeNull();
    await search('');
    expect(names()).toEqual(['جود']);
  });
});
