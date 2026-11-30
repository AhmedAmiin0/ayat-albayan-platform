import { studentProfileFixture } from '@ab/shared/testing';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { history } from '@/features/teaching/booking/trial-date/trial-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { StudentProfilePage } from '@/features/people/students/profile/StudentProfilePage/StudentProfilePage';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: ['booking.write'], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
vi.mock('@/features/finance/subscriptions/balance/BalanceCard/BalanceCard', () => ({
  BalanceCard: () => null,
}));
vi.mock('@/features/people/students/profile/StudentProfileForm/StudentProfileForm', () => ({
  StudentProfileForm: () => null,
}));
vi.mock('@/features/people/students/duplicates/SiblingMerge', () => ({ SiblingMerge: () => null }));

const STUDENT = studentProfileFixture({
  id: 's1',
  status: 'trial',
  guardian: { id: 'g1', name: 'أم سهيلة', phone_e164: '+966500000001', students: [], phones: [] },
  teacher: null,
});

describe('StudentProfilePage: «مواعيد الحلقة التجريبية» (R-STU-05)', () => {
  it('shows the history and «موعد تجريبي جديد» in the student file', async () => {
    routeFetch(apiFetch, [
      ['/students/s1/', []], // the cards below the head (assistants, recordings…): empty
      ['/students/s1', STUDENT],
      ['/booking/trial-dates?studentId=s1', history()],
    ]);
    renderWithClient(<StudentProfilePage studentId="s1" tab="course" onTab={vi.fn()} />);
    expect(await screen.findByTestId('trial-date-history')).toBeTruthy();
    expect(screen.getByRole('button', { name: t.trialDate.action })).toHaveProperty(
      'disabled',
      false,
    );
  });
});
