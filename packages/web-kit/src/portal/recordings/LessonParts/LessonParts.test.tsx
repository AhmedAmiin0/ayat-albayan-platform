import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { recording, signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { LessonParts } from './LessonParts';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const student = { id: 's1', code: 'AB-0001' };
const newestFirst = [
  recording({ id: 'B', duration_seconds: 600 }),
  recording({ id: 'A', duration_seconds: 1800 }),
];
const partLabel = (n: number, minutes: number) =>
  t.lessonFiles.partOption.replace('{n}', String(n)).replace('{minutes}', String(minutes));
const askedFor = (id: string) =>
  mockApi.writes().some((w) => w.path === `/portal/students/s1/recordings/${id}/url`);

afterEach(() => mockApi.reset('write'));

describe('LessonParts', () => {
  it('a lesson in parts: the oldest part plays first, and picking another asks for its link', async () => {
    mockApi.onWrite(() => signed());
    renderPortal(<LessonParts student={student} recordings={newestFirst} />);
    expect(screen.getByRole('group', { name: t.lessonFiles.partsLabel })).toBeTruthy();
    const first = screen.getByRole<HTMLInputElement>('radio', { name: partLabel(1, 30) });
    expect(first.checked).toBe(true);
    await vi.waitFor(() => expect(askedFor('A')).toBe(true));
    expect(askedFor('B')).toBe(false);
    fireEvent.click(screen.getByRole('radio', { name: partLabel(2, 10) }));
    await vi.waitFor(() => expect(askedFor('B')).toBe(true));
  });

  it('a single recording plays without the parts picker', async () => {
    mockApi.onWrite(() => signed());
    renderPortal(<LessonParts student={student} recordings={[recording()]} />);
    await vi.waitFor(() => expect(askedFor('A')).toBe(true));
    expect(screen.queryByRole('group', { name: t.lessonFiles.partsLabel })).toBeNull();
  });

  it('no recordings: nothing is shown and no link is asked for', () => {
    const { container } = renderPortal(<LessonParts student={student} recordings={[]} />);
    expect(container.innerHTML).toBe('');
    expect(mockApi.writes()).toEqual([]);
  });
});
