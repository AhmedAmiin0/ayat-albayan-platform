import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { pupil, teacher } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SalesTeachers } from './SalesTeachers';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const L = t.studentLists;
const S = t.enums.studentStatus;
const TEACHER = teacher({
  active_count: 1,
  trial_count: 0,
  students: [
    pupil(),
    pupil({ id: 's2', code: 'AB-0190', name: 'جود', status: 'expired' }),
    pupil({ id: 's3', code: 'AB-0191', name: 'ريم', status: 'paused' }),
  ],
});

async function openKinds() {
  apiFetch.mockResolvedValue([TEACHER]);
  renderWithQuery(<SalesTeachers />);
  fireEvent.click(await screen.findByRole('button', { name: /أبرار/ }));
  const drawer = screen.getByRole('dialog');
  const kinds = within(drawer).getByRole('group', { name: L.kinds });
  return { drawer, kinds, labels: within(kinds).getAllByRole('button').map((b) => b.textContent) };
}

describe('SalesTeachers drawer: the kinds add up to «الكل» (docs/65 DATA-7)', () => {
  it('package ended and paused students have their own segments', async () => {
    const { labels } = await openKinds();
    expect(labels).toEqual([
      `${L.active}1`,
      `${L.trial}0`,
      `${S.pending_renewal}1`,
      `${S.churned}1`,
      `${L.all}3`,
    ]);
  });

  it('each segment lists only its students, and an empty one says so', async () => {
    const { drawer, kinds } = await openKinds();
    const seg = (label: string) => within(kinds).getByRole('button', { name: new RegExp(label) });
    fireEvent.click(seg(S.pending_renewal));
    expect(within(drawer).getByText('جود')).toBeTruthy();
    expect(within(drawer).queryByText('ريم')).toBeNull();
    fireEvent.click(seg(S.churned));
    expect(within(drawer).getByText('ريم')).toBeTruthy();
    expect(within(drawer).queryByText('جود')).toBeNull();
    fireEvent.click(seg(L.trial));
    expect(within(drawer).getByText(L.emptyTrial)).toBeTruthy();
  });
});
