import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { asked, renderGirlsPage } from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL, JOUD } from '@/features/people/students/list/girls/testing/girls.data';
import {
  NEW_T,
  NOW,
  routeCourse,
  routeSend,
} from '@/features/teaching/course-actions/course-actions-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const W = t.genderRule;
const course = vi.fn();
const send = vi.fn();
let waiting = [GIRL, JOUD];
const page = (items: object[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
  girls_with_man: items.length,
});
const read = (path: string): unknown =>
  path.startsWith('/students?') ? page(waiting) : course(path);

describe('a woman is chosen from the list (R-OPEN-02)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
    waiting = [GIRL, JOUD];
    routeCourse(course);
    routeSend(send);
    mockApi.onRead(byPath(read));
    mockApi.onWrite(bySend((...args: unknown[]) => send(...args)));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('she leaves the list, its number follows, and the page says what was done', async () => {
    renderGirlsPage({ filters: { woman: 'needed' } });
    const act = { name: W.chooseWomanFor.replace('{name}', 'سهيلة') };
    fireEvent.click(await screen.findByRole('button', act));
    fireEvent.change(await screen.findByLabelText(t.courseActions.teacher.pick), {
      target: { value: NEW_T },
    });
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    const before = asked(mockApi, '/students?').length;
    const save = await screen.findByRole('button', { name: t.booking.courseChange.submit });
    waiting = [JOUD];
    fireEvent.click(save);
    expect(await screen.findByText(new RegExp(t.courseActions.teacher.done))).toBeTruthy();
    expect(asked(mockApi, '/students?').length).toBe(before + 1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByText('سهيلة')).toBeNull();
    expect(screen.getByText('جود')).toBeTruthy();
    expect(screen.getByText(t.students.count.replace('{n}', '1'))).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('group', { name: W.filter }));
  });
});
