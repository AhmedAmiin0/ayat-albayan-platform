import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SCHEDULED } from './edit-time-fixture';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';
import { LessonTags } from '@/features/teaching/schedule/lesson/LessonTags';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(async () => []);
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('«عدّل الوقت» next to «غيّر الموعد» (R-SCH-11)', () => {
  it('each button says what it does, in the drawer, before anything is opened', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LessonDrawer lesson={SCHEDULED} onClose={vi.fn()} onDone={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(screen.getByText(t.lessons.timeEdit.captionEdit)).toBeTruthy();
    expect(screen.getByText(t.lessons.timeEdit.captionReschedule)).toBeTruthy();
    // One label, so the hint quotes the real button.
    expect(t.lessons.event.reschedule).toBe(t.lessons.rescheduleSubmit);
    expect(t.lessons.timeEdit.vsReschedule).toContain(`«${t.lessons.event.reschedule}»`);
  });

  it('the «عُدّل الوقت» tag is a note with «كان …» as its tooltip, not a pill that looks pressable', () => {
    const edited = lesson({
      time_edit: {
        at: '2026-10-03T08:00:00.000Z',
        reason: null,
        was: { starts_at: '2026-10-04T13:00:00.000Z', ends_at: '2026-10-04T13:45:00.000Z' },
      },
    });
    render(<LessonTags lesson={edited} />);
    const tag = screen.getByText(t.lessons.timeEdit.tag);
    expect(tag.getAttribute('title')).toMatch(/كان: .* 4:00 م/);
    expect(tag.className).not.toMatch(/\bborder\b/);
  });
});
