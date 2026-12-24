import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { CardLessons } from '@/features/teaching/course-actions/card/CardLessons';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const lesson = (n: number) => ({
  id: `l${n}`,
  startsAt: `2026-12-0${n}T14:00:00Z`,
  status: 'confirmed' as const,
});
const LESSONS = [1, 2, 3, 4, 5].map(lesson);
const c = t.courseCard;
const allLabel = (n: number) => c.allUpcoming.replace('{n}', String(n));
const rowsIn = (root: HTMLElement) => within(root).getAllByRole('listitem');

describe('CardLessons (UX-R2-30)', () => {
  it('shows the next three lessons and opens all of them in a drawer', () => {
    renderWithClient(<CardLessons studentId="s1" lessons={LESSONS} onDone={vi.fn()} />);
    const card = screen.getByRole('region', { name: c.upcoming });
    expect(rowsIn(card)).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: allLabel(5) }));
    expect(rowsIn(screen.getByRole('dialog', { name: c.upcoming }))).toHaveLength(5);
  });

  it('a row in the drawer swaps it for that lesson’s drawer', () => {
    renderWithClient(<CardLessons studentId="s1" lessons={LESSONS} onDone={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: allLabel(5) }));
    const all = screen.getByRole('dialog', { name: c.upcoming });
    const fourth = rowsIn(all)[3] ?? all;
    fireEvent.click(within(fourth).getByRole('button'));
    expect(screen.queryByRole('dialog', { name: c.upcoming })).toBeNull();
    expect(screen.getByRole('dialog', { name: t.lessons.details })).toBeTruthy();
  });

  it('three or fewer lessons need no «all» button', () => {
    renderWithClient(<CardLessons studentId="s1" lessons={LESSONS.slice(0, 3)} onDone={vi.fn()} />);
    expect(screen.queryByRole('button', { name: allLabel(3) })).toBeNull();
  });

  it('no lessons says so', () => {
    renderWithClient(<CardLessons studentId="s1" lessons={[]} onDone={vi.fn()} />);
    expect(screen.getByText(c.noUpcoming)).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
