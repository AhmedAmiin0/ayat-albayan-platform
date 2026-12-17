import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid, lesson } from '@ab/web-kit/portal/portal.fixtures';
import { portalApi } from '@ab/web-kit/portal/portal.api-fixture';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { LessonsPanel } from '@ab/web-kit/portal/lessons/LessonsPanel';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// lesson(): 16:00Z on 27 Oct, its join window 15:50–16:45; an hour before it.
const NOW = new Date('2026-10-27T15:00:00.000Z');
const later = lesson({
  id: 'l2',
  starts_at: '2026-10-28T16:00:00.000Z',
  ends_at: '2026-10-28T16:30:00.000Z',
  teacher: { display_name_ar: 'مريم', display_name_en: null },
  window: {
    state: 'open',
    opens_at: '2026-10-28T15:50:00.000Z',
    closes_at: '2026-10-28T16:45:00.000Z',
  },
});

const answer = (lessons: object[]) => mockApi.onRead(byPath(portalApi({ lessons: { lessons } })));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset('read');
});

describe('LessonsPanel: the lessons ahead', () => {
  it('lists each lesson as a card with its teacher, read from the student lessons', async () => {
    answer([lesson(), later]);
    renderPortal(<LessonsPanel student={kid()} />);
    await vi.waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(screen.getByText(t.portal.withTeacher.replace('{teacher}', 'أبرار'))).toBeTruthy();
    expect(screen.getByText(t.portal.withTeacher.replace('{teacher}', 'مريم'))).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/portal/students/s1/lessons' });
  });

  it('no lesson ahead shows the empty state with its hint', async () => {
    answer([]);
    renderPortal(<LessonsPanel student={kid()} />);
    expect(await screen.findByText(t.portal.lessonsEmpty)).toBeTruthy();
    expect(screen.getByText(t.portal.lessonsEmptyHint)).toBeTruthy();
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('exceptNext leaves out the next lesson, shown above the tabs already', async () => {
    answer([lesson(), later]);
    renderPortal(<LessonsPanel student={kid()} exceptNext />);
    await vi.waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(screen.getByText(t.portal.withTeacher.replace('{teacher}', 'مريم'))).toBeTruthy();
    expect(screen.queryByText(t.portal.withTeacher.replace('{teacher}', 'أبرار'))).toBeNull();
  });

  it('exceptNext with only the next lesson says one quiet line, not an empty box', async () => {
    answer([lesson()]);
    renderPortal(<LessonsPanel student={kid()} exceptNext />);
    expect(await screen.findByText(t.portal.app.home.noMore)).toBeTruthy();
    expect(screen.queryByText(t.portal.lessonsEmpty)).toBeNull();
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
