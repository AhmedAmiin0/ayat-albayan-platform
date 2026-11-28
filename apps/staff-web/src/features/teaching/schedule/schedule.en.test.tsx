import en from '@ab/shared/i18n/en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { conflictText } from './reschedule/ConflictNotice';
import { answered, JOUD, lesson, SUHAILA } from './lesson/lesson-fixture';
import { LessonDetails } from './lesson/LessonDetails';
import { studentNames } from './lesson/lessons';
import { ProposalsPanel } from './reschedule/proposals/ProposalsPanel';
import { locale } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C24 = { cycle: '24', locale, tz: 'Asia/Riyadh' } as const;

// The UI in English (LTR): dates, joiners and the proposal arrow follow it, not the Arabic default.
vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const PENDING = {
  id: 'p1',
  proposed_starts_at: '2026-10-05T15:00:00.000Z',
  note: null,
  created_at: '2026-10-03T08:00:00.000Z',
};
const mockApi = mockCall();
mockApi.onRead(async () => [answered(lesson({ pending_proposal: PENDING }))]);
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ARABIC = /[؀-ۿ]/;

describe('schedule screens in English', () => {
  it('the drawer reads the lesson time in English', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LessonDetails lesson={lesson()} />
      </QueryClientProvider>,
    );
    expect(screen.getByText(`Sunday 4 October 5:00 PM ${en.schedule.viewerTime}`)).toBeTruthy();
  });

  it('a time-change request reads old → new, the way LTR text runs', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ProposalsPanel onOpen={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(
      await screen.findByText('Sunday 4 October 5:00 PM → Monday 5 October 6:00 PM'),
    ).toBeTruthy();
  });

  it('a clash on the teacher’s clock joins with «, »', () => {
    // Winter: Cairo (UTC+2) reads another clock than the Riyadh viewer.
    const kind = 'outside_availability' as const;
    const clash = {
      kind,
      startsAt: '2026-12-06T14:00:00.000Z',
      endsAt: '2026-12-06T14:45:00.000Z',
    };
    const text = conflictText(clash, C24, 'Africa/Cairo');
    expect(text).toContain('Sunday 6 December 17:00, Teacher: 16:00');
    expect(text).not.toMatch(ARABIC);
  });

  it('a group’s names join with «and»', () => {
    expect(studentNames(lesson({ students: [SUHAILA, JOUD] }))).toBe(
      `${SUHAILA.name} and ${JOUD.name}`,
    );
  });
});
