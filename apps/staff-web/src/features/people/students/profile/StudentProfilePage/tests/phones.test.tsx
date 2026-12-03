import { studentProfileFixture } from '@ab/shared/testing';
import { formatPhone } from '@ab/core';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@/features/finance/subscriptions/balance/BalanceCard/BalanceCard', () => ({
  BalanceCard: () => null,
}));
vi.mock('@/features/people/students/profile/StudentProfileForm/StudentProfileForm', () => ({
  StudentProfileForm: () => null,
}));
vi.mock('@/features/people/students/duplicates/SiblingMerge', () => ({ SiblingMerge: () => null }));

// The family's second number in the file's meta line, beside the main one.
const MAIN = '+966500000001';
const SECOND = '+966552220000';
const guardian = (phones: { phone_e164: string; is_primary: boolean }[] = []) => ({
  id: 'g1',
  name: 'أم سهيلة',
  phone_e164: MAIN,
  students: [],
  phones,
});
const STUDENT = studentProfileFixture({ id: 's1', teacher: null });

const meta = () => screen.getByText(t.students.code, { selector: 'dt' }).closest('dl');
const terms = () => [...(meta()?.querySelectorAll('dt') ?? [])].map((d) => d.textContent);

function renderPage(g: ReturnType<typeof guardian>) {
  routeFetch(apiFetch, [
    ['/students/s1/course-pause', { open: null, history: [] }],
    ['/students/s1/', []],
    ['/students/s1', { ...STUDENT, guardian: g }],
  ]);
  renderWithClient(<StudentProfilePage studentId="s1" tab="course" onTab={vi.fn()} />);
}

describe('StudentProfilePage: «الرقم الثاني»', () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it('shows the second number after the guardian’s phone', async () => {
    renderPage(
      guardian([
        { phone_e164: MAIN, is_primary: true },
        { phone_e164: SECOND, is_primary: false },
      ]),
    );
    expect(await screen.findByRole('link', { name: t.reports.history })).toBeTruthy();
    expect(terms()).toEqual([
      t.students.code,
      t.students.guardian,
      t.students.guardianPhone,
      t.guardians.secondPhone,
      t.students.effectiveLink,
    ]);
    expect(meta()?.querySelectorAll('dd')[3]?.textContent).toBe(formatPhone(SECOND));
  });

  it('«العائلة» (owner 2026-11-02): the guardian name opens the family chat', async () => {
    renderPage(guardian());
    const link = await screen.findByRole('link', { name: 'أم سهيلة' });
    expect(link.getAttribute('href')).toBe(`/admin/inbox?page=1&phone=${encodeURIComponent(MAIN)}`);
  });

  it.each([
    ['only the main number', guardian([{ phone_e164: MAIN, is_primary: true }])],
    ['an empty phone list', guardian()],
  ])('no row with %s', async (_, g) => {
    renderPage(g);
    expect(await screen.findByRole('link', { name: t.reports.history })).toBeTruthy();
    expect(terms()).toEqual([
      t.students.code,
      t.students.guardian,
      t.students.guardianPhone,
      t.students.effectiveLink,
    ]);
  });
});
