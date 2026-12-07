import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { LessonRows } from '@/features/teaching/booking/steps/slots/lesson-rows/LessonRows';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// The device says Saturday 12:00 in Riyadh; the API's Date header says Sunday 18:00.
const DEVICE = new Date('2026-10-03T09:00:00.000Z');
const SERVER = 'Sun, 04 Oct 2026 15:00:00 GMT';

function pickSunday(time: string) {
  mockApi.onRead(() => ({ teacher_tz: 'Asia/Riyadh', step_min: 45, slots: [] }));
  const draft = { ...emptyDraft(), tz: 'Asia/Riyadh', teacher: { ...ABRAR, tz: 'Asia/Riyadh' } };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonRows draft={draft} onChange={vi.fn()} />
    </QueryClientProvider>,
  );
  const row = screen.getByRole('group', { name: t.lessonTimes.row.replace('{n}', '1') });
  fireEvent.change(within(row).getByLabelText(t.lessonTimes.date), {
    target: { value: '2026-10-04' },
  });
  fireEvent.change(within(row).getByLabelText(t.lessonTimes.time), { target: { value: time } });
}

describe('LessonRows reads «past» by the server clock (docs/57 R16, R-SCH-01)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(DEVICE);
  });
  afterEach(() => {
    learnServerTime(DEVICE.toUTCString(), deviceNowMs());
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('a time the skewed device still sees ahead is past by the server time', () => {
    learnServerTime(SERVER, deviceNowMs());
    pickSunday('17:00');
    expect(screen.getByText(t.lessonTimes.past)).toBeTruthy();
  });

  it('the same time is not past while the device clock is right', () => {
    pickSunday('17:00');
    expect(screen.queryByText(t.lessonTimes.past)).toBeNull();
  });
});
