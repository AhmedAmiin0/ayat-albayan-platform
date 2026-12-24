import type { SchedulePeriod, TeacherMe } from '@ab/schedule';
import { currentServerNow } from '@ab/client-core';
import { stepPeriod } from '@ab/schedule';
import { weekStart, zonedPartsIn } from '@ab/time';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { periodTitle } from '@/features/teaching/schedule';
import { TeacherCalendar } from '@/features/teaching/teacher/TeacherCalendar';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ME: TeacherMe = {
  id: 't-1',
  display_name_ar: 'معلمة',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};

function Page() {
  const [period, setPeriod] = useState<SchedulePeriod>('month');
  return <TeacherCalendar period={period} onPeriod={setPeriod} />;
}

describe('TeacherCalendar keeps one date across its periods', () => {
  it('two months ahead, the week shown is the week of that date', async () => {
    mockApi.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : []));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    );
    const next = await screen.findByRole('button', { name: t.teacherSchedule.nextMonth });
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewWeek }));
    const today = zonedPartsIn(currentServerNow(), 'Asia/Riyadh').date;
    const week = weekStart(stepPeriod('month', today, 2));
    expect(await screen.findByText(periodTitle('week', week))).toBeTruthy();
  });
});
