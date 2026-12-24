import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { teacherFixture } from '@ab/shared/testing';
import { t } from '@ab/web-kit';
import { renderLeave } from '@/test/leave-harness';
import { TeacherTabPanel } from '@/features/people/teachers/detail/TeacherDetailPage/TeacherTabPanel';
import { CAIRO, OFF, TEACHER } from '@/features/people/teachers/time-off/testing/leave.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const HINT = t.hr.standIn.web.zoneHint.replace('{city}', 'القاهرة');

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', `/teachers/${TEACHER}/time-off`, [OFF]);
});

describe('the days off tab of a teacher file', () => {
  const teacher = teacherFixture({ id: TEACHER, tz: CAIRO });

  it('reads in the zone of the teacher while the leave part is on', async () => {
    renderLeave(<TeacherTabPanel teacher={teacher} tab="timeoff" />);
    expect(await screen.findByText(HINT)).toBeTruthy();
  });

  it('reads in the zone of the device while it is off', async () => {
    renderLeave(<TeacherTabPanel teacher={teacher} tab="timeoff" />, { on: false });
    expect(await screen.findByText(t.availability.timeOffTzHint)).toBeTruthy();
  });
});
