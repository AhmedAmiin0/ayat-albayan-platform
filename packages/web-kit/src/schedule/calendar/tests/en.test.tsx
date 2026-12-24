import en from '@ab/shared/i18n/en.json';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CalendarWeek } from '@ab/web-kit/schedule/calendar/CalendarWeek';
import {
  aLesson,
  fixtureEntry,
  fixtureWeek,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));

it('reads in English with 12-hour axis labels', () => {
  const lesson = aLesson({ id: 'A', date: '2026-10-04', hour: 17 });
  render(
    <div dir="ltr">
      <CalendarWeek
        view={fixtureWeek([lesson], '2026-10-04T15:30:00.000Z')}
        entry={fixtureEntry}
        onLesson={vi.fn()}
        onDay={vi.fn()}
      />
    </div>,
  );
  expect(screen.getByRole('button', { name: 'Open Sunday 4 October, Lessons: 1' })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Student A with Teacher B/ }).textContent).toContain(
    '5:00 PM',
  );
  expect(screen.getByRole('region', { name: en.scheduleViews.weekGrid }).textContent).toContain(
    '5 PM',
  );
});
