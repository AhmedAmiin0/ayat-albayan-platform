import type { StaffPage } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { askedPages, openList } from '@/features/people/staff/testing/list-host';
import { HUDA, NOURA, pageOf } from '@/features/people/staff/testing/people';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const counts = { working: 2 };
const pages = (asked: URLSearchParams): StaffPage =>
  asked.get('cursor') === 'two'
    ? pageOf([NOURA], { counts })
    : pageOf([HUDA], { counts, next_cursor: 'two' });
const next = () => screen.getByRole<HTMLButtonElement>('button', { name: t.common.nextPage });
const prev = () => screen.getByRole<HTMLButtonElement>('button', { name: t.common.prevPage });

describe('walking the pages of the staff list', () => {
  it('next takes the cursor of the page, back returns to the one before', async () => {
    openList(mockApi, { pages });
    await screen.findByRole('link', { name: HUDA.name });
    expect(screen.getByText('موظفان يعملان الآن')).toBeTruthy();
    expect(prev().disabled).toBe(true);
    fireEvent.click(next());
    await screen.findByRole('link', { name: NOURA.name });
    expect(screen.queryByRole('link', { name: HUDA.name })).toBeNull();
    expect(next().disabled).toBe(true);
    fireEvent.click(prev());
    await screen.findByRole('link', { name: HUDA.name });
    expect(askedPages(mockApi).slice(0, 2)).toEqual([{}, { cursor: 'two' }]);
  });

  it('a new filter starts at the first page', async () => {
    openList(mockApi, { pages, search: { after: ['two'] } });
    await screen.findByRole('link', { name: NOURA.name });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'هدى' } });
    await waitFor(() => expect(askedPages(mockApi).at(-1)).toEqual({ q: 'هدى' }));
  });

  it('a later page that emptied meanwhile keeps the way back and is not «nobody at all»', async () => {
    const emptied = () => pageOf([], { counts });
    openList(mockApi, { pages: emptied, search: { after: ['two'] } });
    await screen.findByRole('button', { name: t.common.prevPage });
    expect(screen.queryByText(t.hr.list.empty)).toBeNull();
    expect(prev().disabled).toBe(false);
  });

  it('one page needs no way to another', async () => {
    openList(mockApi, { pages: [HUDA] });
    await screen.findByRole('link', { name: HUDA.name });
    expect(screen.queryByRole('button', { name: t.common.nextPage })).toBeNull();
  });
});
