import type { SalesCourseView, WeeklySlotsResponse } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { aWeeklyRead } from '@ab/shared/testing';
import { pickDay } from '@/booking/testing/course-days';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient } from '@/test/query';
import { seedFullAccess } from '@/test/staff-me';
import { courseView } from './fixtures';

// Test-only helpers for the course wizard tests (the jest.mock calls stay in each test file).

interface CourseAnswers {
  view: SalesCourseView;
  weekly: WeeklySlotsResponse;
}

/**
 * A GET answerer for the mocked apiFetch: the course view, the teachers and their free times, on
 * the assistant's routes or (root '/booking') on those of staff who book.
 */
export function fakeCourseApi(view: SalesCourseView = courseView(), root = '/sales/booking') {
  const api: CourseAnswers = { view, weekly: aWeeklyRead().build() };
  const fetch = (path: string): Promise<unknown> => {
    if (path.startsWith(`${root}/course`)) return Promise.resolve(api.view);
    if (path.startsWith(`${root}/teachers`)) return Promise.resolve([maryam, noAvailability]);
    if (path.startsWith(`${root}/weekly-slots`)) return Promise.resolve(api.weekly);
    return Promise.reject(new Error(`unexpected GET ${path}`));
  };
  return { api, fetch };
}

/** Signed in as the sales role (self.sales): the wizard runs on the assistant's routes. */
export function salesClient() {
  const client = createTestQueryClient();
  seedFullAccess(client, 'sales');
  return client;
}

export const press = async (role: 'button' | 'checkbox', name: string | RegExp) =>
  fireEvent.press(await screen.findByRole(role, { name }));

export const isDisabled = (name: string) =>
  screen.getByRole('button', { name }).props.accessibilityState?.disabled === true;

export async function pressEnabled(name: string) {
  await screen.findByRole('button', { name });
  await waitFor(() => expect(isDisabled(name)).toBe(false));
  await press('button', name);
}

export async function walkToReview() {
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await pickDay(0, '17:00'); // SUN_17, Riyadh
  await pickDay(4, '18:00'); // THU_18
  await press('button', t.booking.next);
  await screen.findByRole('button', { name: t.booking.submit });
}
